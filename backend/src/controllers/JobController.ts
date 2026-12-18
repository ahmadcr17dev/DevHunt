import { Response } from "express";
import JobModel, { IJob } from "../models/JobModel";
import ApplicationModel from "../models/ApplicationModel";
import UserModel from "../models/UserModel";
import { notify } from "./NotificationController";
import { deleteJobsCascade } from "../utils/cascade";
import { isITCategory } from "../constants/categories";
import { AuthRequest } from "../middlewares/AuthMiddleware";
import { asString, escapeRegex, firstString, isObjectId } from "../utils/sanitize";

const HandleMongooseError = (err: unknown, res: Response) => {
    const e = err as { name?: string; errors?: Record<string, { path: string; message: string }> };
    if (e?.name === "ValidationError" && e.errors) {
        // "jobSkills.3" -> "jobSkills", so the form can show it under the right field
        const errors = Object.values(e.errors).map((x) => ({ field: x.path.split(".")[0], message: x.message }));
        return res.status(400).json({ success: false, message: "Validation failed", errors });
    }
    if (e?.name === "CastError") {
        return res.status(400).json({ success: false, message: "Invalid ID format" });
    }
    console.error("Job controller error:", err);
    return res.status(500).json({ success: false, message: "Internal Server Error" });
};

/**
 * Employer fields anyone may see on a public job. Never `username`: it is the
 * login name, and publishing it would hand attackers half of every employer's credentials.
 */
const PUBLIC_EMPLOYER_FIELDS = "fullname companyName";

/** Fields an employer may set on a job. `employer`, `status` and timestamps are server-controlled. */
const STRING_FIELDS = [
    "jobTitle",
    "companyName",
    "companyLocation",
    "jobType",
    "jobLocation",
    "jobLocationType",
    "jobDescription",
    "jobResponsibilities",
    "jobRequirements",
    "jobCategory",
    "salaryCurrency",
    "salaryType",
] as const;

type JobPayload = Partial<Pick<IJob, (typeof STRING_FIELDS)[number] | "jobSkills" | "minSalary" | "maxSalary" | "expireAt">>;

const buildJobPayload = (body: unknown): { payload: JobPayload; error?: string } => {
    const src = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
    const payload: Record<string, unknown> = {};

    for (const field of STRING_FIELDS) {
        const value = asString(src[field]);
        if (value !== undefined) payload[field] = value;
    }

    if (payload.jobCategory !== undefined && !isITCategory(payload.jobCategory)) {
        return { payload: {}, error: "Choose an IT job category from the list" };
    }

    if (src.jobSkills !== undefined) {
        const raw = Array.isArray(src.jobSkills)
            ? src.jobSkills
            : typeof src.jobSkills === "string"
                ? src.jobSkills.split(",")
                : [];
        payload.jobSkills = raw
            .filter((s): s is string => typeof s === "string")
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 50);
    }

    for (const field of ["minSalary", "maxSalary"] as const) {
        if (src[field] !== undefined && src[field] !== "") {
            const n = Number(src[field]);
            if (!Number.isFinite(n) || n < 0) return { payload: {}, error: `${field} must be a positive number` };
            payload[field] = n;
        }
    }

    if (src.expireAt !== undefined && src.expireAt !== "") {
        const d = new Date(String(src.expireAt));
        if (Number.isNaN(d.getTime())) return { payload: {}, error: "expireAt must be a valid date" };
        payload.expireAt = d;
    }

    return { payload: payload as JobPayload };
};

const validateSalaryAndExpiry = (
    min: number | undefined,
    max: number | undefined,
    expireAt: Date | undefined,
    checkExpiry: boolean
): string | undefined => {
    if (min !== undefined && max !== undefined && min > max) {
        return "Minimum salary cannot be greater than maximum salary";
    }
    if (checkExpiry && expireAt && expireAt.getTime() <= Date.now()) {
        return "Expiry date must be in the future";
    }
    return undefined;
};

const CreateJob = async (req: AuthRequest, res: Response) => {
    try {
        const { payload, error } = buildJobPayload(req.body);
        if (error) return res.status(400).json({ success: false, message: error });

        const validationError = validateSalaryAndExpiry(payload.minSalary, payload.maxSalary, payload.expireAt, true);
        if (validationError) return res.status(400).json({ success: false, message: validationError });

        const job = await JobModel.create({ ...payload, employer: req.user!._id, status: "active" });
        return res.status(201).json({ success: true, message: "Job Created Successfully", job });
    } catch (err) {
        return HandleMongooseError(err, res);
    }
};

const SORTS: Record<string, Record<string, 1 | -1>> = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    salary: { maxSalary: -1, createdAt: -1 },
};

const GetAllJobs = async (req: AuthRequest, res: Response) => {
    try {
        const search = firstString(req.query.search).trim().slice(0, 100);
        const location = firstString(req.query.location).trim().slice(0, 100);
        const jobType = firstString(req.query.jobType);
        const jobLocationType = firstString(req.query.jobLocationType);
        const jobCategory = firstString(req.query.jobCategory);
        const sortKey = firstString(req.query.sort) || "newest";

        const query: Record<string, unknown> = {
            status: "active",
            expireAt: { $gte: new Date() },
        };

        if (search) {
            const rx = { $regex: escapeRegex(search), $options: "i" };
            query.$or = [{ jobTitle: rx }, { companyName: rx }, { jobSkills: rx }, { jobCategory: rx }];
        }
        if (location) {
            const rx = { $regex: escapeRegex(location), $options: "i" };
            query.$and = [{ $or: [{ jobLocation: rx }, { companyLocation: rx }] }];
        }
        if (jobType) query.jobType = jobType;
        if (jobLocationType) query.jobLocationType = jobLocationType;
        if (jobCategory) query.jobCategory = jobCategory;

        const parsedLimit = Math.min(Math.max(parseInt(firstString(req.query.limit) || "10", 10) || 10, 1), 50);
        const parsedSkip = Math.max(parseInt(firstString(req.query.skip) || "0", 10) || 0, 0);

        const [jobs, total] = await Promise.all([
            JobModel.find(query)
                .populate("employer", PUBLIC_EMPLOYER_FIELDS)
                .sort(SORTS[sortKey] || SORTS.newest)
                .skip(parsedSkip)
                .limit(parsedLimit),
            JobModel.countDocuments(query),
        ]);

        return res.status(200).json({
            success: true,
            jobs,
            total,
            skip: parsedSkip,
            limit: parsedLimit,
            hasMore: parsedSkip + jobs.length < total,
        });
    } catch (err) {
        return HandleMongooseError(err, res);
    }
};

const GetMyJobs = async (req: AuthRequest, res: Response) => {
    try {
        const jobs = await JobModel.find({ employer: req.user!._id }).sort({ createdAt: -1 });
        return res.status(200).json({ success: true, jobs });
    } catch (err) {
        return HandleMongooseError(err, res);
    }
};

const GetJobsByID = async (req: AuthRequest, res: Response) => {
    try {
        const id = firstString(req.params.id);
        if (!isObjectId(id)) {
            return res.status(404).json({ success: false, message: "Job not found" });
        }
        const job = await JobModel.findById(id).populate("employer", PUBLIC_EMPLOYER_FIELDS);
        if (!job) {
            return res.status(404).json({ success: false, message: "Job not found" });
        }
        return res.status(200).json({ success: true, job });
    } catch (err) {
        return HandleMongooseError(err, res);
    }
};

const UpdateJob = async (req: AuthRequest, res: Response) => {
    try {
        const id = firstString(req.params.id);
        if (!isObjectId(id)) {
            return res.status(404).json({ success: false, message: "Job not found or unauthorized" });
        }
        const job = await JobModel.findOne({ _id: id, employer: req.user!._id });
        if (!job) {
            return res.status(404).json({ success: false, message: "Job not found or unauthorized" });
        }

        const { payload, error } = buildJobPayload(req.body);
        if (error) return res.status(400).json({ success: false, message: error });

        const expiryChanged =
            payload.expireAt !== undefined && payload.expireAt.getTime() !== job.expireAt?.getTime();
        const validationError = validateSalaryAndExpiry(
            payload.minSalary ?? job.minSalary,
            payload.maxSalary ?? job.maxSalary,
            payload.expireAt,
            expiryChanged
        );
        if (validationError) return res.status(400).json({ success: false, message: validationError });

        job.set(payload);
        await job.save();
        return res.status(200).json({ success: true, message: "Job Updated", job });
    } catch (err) {
        return HandleMongooseError(err, res);
    }
};

const DeleteJob = async (req: AuthRequest, res: Response) => {
    try {
        const id = firstString(req.params.id);
        if (!isObjectId(id)) {
            return res.status(404).json({ success: false, message: "Job not found or unauthorized" });
        }
        const job = await JobModel.findOne({ _id: id, employer: req.user!._id }).select("_id");
        if (!job) {
            return res.status(404).json({ success: false, message: "Job not found or unauthorized" });
        }
        await deleteJobsCascade([job._id]);
        return res.status(200).json({ success: true, message: "Job Deleted" });
    } catch (err) {
        return HandleMongooseError(err, res);
    }
};

const ToggleJobStatus = async (req: AuthRequest, res: Response) => {
    try {
        const id = firstString(req.params.id);
        if (!isObjectId(id)) {
            return res.status(404).json({ success: false, message: "Job not found or unauthorized" });
        }
        const job = await JobModel.findOne({ _id: id, employer: req.user!._id });
        if (!job) return res.status(404).json({ success: false, message: "Job not found or unauthorized" });

        job.status = job.status === "active" ? "closed" : "active";
        await job.save();

        if (job.status === "closed") {
            const pending = await ApplicationModel.find({ job: job._id, status: { $in: ["pending", "reviewed"] } })
                .select("applicant");
            await notify(
                pending.map((a) => ({
                    user: a.applicant,
                    type: "job_closed" as const,
                    message: `${job.jobTitle} at ${job.companyName} is no longer accepting applications`,
                    link: `/jobdetail/${job._id}`,
                    job: job._id,
                }))
            );
        }
        return res.status(200).json({ success: true, message: `Job is now ${job.status}.`, job });
    } catch (err) {
        return HandleMongooseError(err, res);
    }
};

const SaveJob = async (req: AuthRequest, res: Response) => {
    try {
        const id = firstString(req.params.id);
        if (!isObjectId(id) || !(await JobModel.exists({ _id: id }))) {
            return res.status(404).json({ success: false, message: "Job not found" });
        }
        const user = await UserModel.findByIdAndUpdate(
            req.user!._id,
            { $addToSet: { savedJobs: id } },
            { new: true }
        ).select("savedJobs");
        return res.status(200).json({ success: true, message: "Job saved", savedJobs: user?.savedJobs ?? [] });
    } catch (err) {
        return HandleMongooseError(err, res);
    }
};

const UnsaveJob = async (req: AuthRequest, res: Response) => {
    try {
        const id = firstString(req.params.id);
        if (!isObjectId(id)) {
            return res.status(404).json({ success: false, message: "Job not found" });
        }
        const user = await UserModel.findByIdAndUpdate(
            req.user!._id,
            { $pull: { savedJobs: id } },
            { new: true }
        ).select("savedJobs");
        return res.status(200).json({ success: true, message: "Job removed from saved", savedJobs: user?.savedJobs ?? [] });
    } catch (err) {
        return HandleMongooseError(err, res);
    }
};

const GetSavedJobs = async (req: AuthRequest, res: Response) => {
    try {
        const user = await UserModel.findById(req.user!._id).select("savedJobs");
        if (!user) return res.status(404).json({ success: false, message: "User not found" });

        const jobs = await JobModel.find({ _id: { $in: user.savedJobs } })
            .populate("employer", PUBLIC_EMPLOYER_FIELDS)
            .sort({ createdAt: -1 });

        // Drop ids of jobs that were deleted since they were saved
        if (jobs.length !== user.savedJobs.length) {
            user.savedJobs = jobs.map((j) => j._id) as typeof user.savedJobs;
            await user.save({ validateBeforeSave: false });
        }

        return res.status(200).json({ success: true, jobs });
    } catch (err) {
        return HandleMongooseError(err, res);
    }
};

export {
    HandleMongooseError,
    CreateJob,
    GetAllJobs,
    GetMyJobs,
    GetJobsByID,
    UpdateJob,
    DeleteJob,
    ToggleJobStatus,
    SaveJob,
    UnsaveJob,
    GetSavedJobs,
};
