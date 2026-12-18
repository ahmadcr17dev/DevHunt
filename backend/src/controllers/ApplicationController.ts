import { Response } from "express";
import mongoose from "mongoose";
import ApplicationModel from "../models/ApplicationModel";
import JobModel from "../models/JobModel";
import UserModel from "../models/UserModel";
import NotificationModel from "../models/NotificationModel";
import { AuthRequest } from "../middlewares/AuthMiddleware";
import { notify } from "./NotificationController";

const paramId = (value: string | string[] | undefined): string =>
    Array.isArray(value) ? value[0] || "" : value || "";

const ApplyToJob = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user?._id) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const jobId = paramId(req.params.jobId);
        if (!mongoose.Types.ObjectId.isValid(jobId)) {
            return res.status(404).json({ success: false, message: "Job not found" });
        }

        const job = await JobModel.findById(jobId);
        if (!job) {
            return res.status(404).json({ success: false, message: "Job not found" });
        }

        if (job.employer.toString() === req.user._id) {
            return res.status(403).json({
                success: false,
                message: "You cannot apply to your own job",
            });
        }

        if (job.status !== "active" || job.expireAt < new Date()) {
            return res.status(403).json({
                success: false,
                message: "This job is not accepting applications",
            });
        }

        const coverLetter =
            typeof req.body?.coverLetter === "string" ? req.body.coverLetter.trim() : undefined;

        if (coverLetter && coverLetter.length > 2000) {
            return res.status(400).json({
                success: false,
                message: "Cover letter must be at most 2000 characters",
            });
        }

        const application = await ApplicationModel.create({
            job: job._id,
            applicant: req.user._id,
            coverLetter: coverLetter || undefined,
        });

        const applicant = await UserModel.findById(req.user._id).select("fullname username");
        await notify({
            user: job.employer,
            type: "new_applicant",
            message: `${applicant?.fullname || applicant?.username || "Someone"} applied to ${job.jobTitle}`,
            link: `/employer/jobs/${job._id}/applicants`,
            job: job._id,
            application: application._id,
        });

        return res.status(201).json({
            success: true,
            message: "Application submitted",
            application,
        });
    } catch (err: unknown) {
        if (
            err &&
            typeof err === "object" &&
            "code" in err &&
            (err as { code?: number }).code === 11000
        ) {
            return res.status(409).json({
                success: false,
                message: "You have already applied to this job",
            });
        }
        console.error("ApplyToJob Error:", err);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

const GetMyApplications = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user?._id) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const applications = await ApplicationModel.find({ applicant: req.user._id })
            .populate("job", "jobTitle companyName companyLocation status expireAt")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            applications,
        });
    } catch (err) {
        console.error("GetMyApplications Error:", err);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

const GetJobApplicants = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user?._id) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const jobId = paramId(req.params.jobId);
        if (!mongoose.Types.ObjectId.isValid(jobId)) {
            return res.status(404).json({ success: false, message: "Job not found" });
        }

        const job = await JobModel.findById(jobId);
        if (!job) {
            return res.status(404).json({ success: false, message: "Job not found" });
        }

        if (job.employer.toString() !== req.user._id) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only view applicants for your own jobs",
            });
        }

        const applications = await ApplicationModel.find({ job: job._id })
            .populate(
                "applicant",
                "username fullname email phone location jobTitle skills domain bio linkedinUrl portfolioUrl experienceYears education availability workPreference"
            )
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            job: {
                _id: job._id,
                jobTitle: job.jobTitle,
                companyName: job.companyName,
            },
            applications,
        });
    } catch (err) {
        console.error("GetJobApplicants Error:", err);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

const UpdateApplicationStatus = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user?._id) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const applicationId = paramId(req.params.applicationId);
        if (!mongoose.Types.ObjectId.isValid(applicationId)) {
            return res.status(404).json({ success: false, message: "Application not found" });
        }

        const status = req.body?.status as string | undefined;
        const allowed = ["pending", "reviewed", "rejected", "accepted"] as const;
        if (!status || !allowed.includes(status as (typeof allowed)[number])) {
            return res.status(400).json({
                success: false,
                message: "Status must be pending, reviewed, rejected, or accepted",
            });
        }

        const application = await ApplicationModel.findById(applicationId);
        if (!application) {
            return res.status(404).json({ success: false, message: "Application not found" });
        }

        const job = await JobModel.findById(application.job);
        if (!job) {
            return res.status(404).json({ success: false, message: "Job not found" });
        }

        if (job.employer.toString() !== req.user._id) {
            return res.status(403).json({
                success: false,
                message: "Access denied. You can only update applications for your own jobs",
            });
        }

        const previousStatus = application.status;
        application.status = status as (typeof allowed)[number];
        await application.save();

        if (previousStatus !== application.status) {
            const label: Record<string, string> = {
                pending: "moved back to pending",
                reviewed: "reviewed",
                rejected: "not selected",
                accepted: "accepted",
            };
            await notify({
                user: application.applicant,
                type: "status_changed",
                message: `Your application for ${job.jobTitle} at ${job.companyName} was ${label[application.status]}`,
                link: "/applications",
                job: job._id,
            });
        }

        return res.status(200).json({
            success: true,
            message: "Application status updated",
            application,
        });
    } catch (err) {
        console.error("UpdateApplicationStatus Error:", err);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

/** Seeker withdraws their own application while it is still pending. */
const WithdrawApplication = async (req: AuthRequest, res: Response) => {
    try {
        const applicationId = paramId(req.params.applicationId);
        if (!mongoose.Types.ObjectId.isValid(applicationId)) {
            return res.status(404).json({ success: false, message: "Application not found" });
        }

        const application = await ApplicationModel.findOne({
            _id: applicationId,
            applicant: req.user!._id,
        });
        if (!application) {
            return res.status(404).json({ success: false, message: "Application not found" });
        }
        if (application.status !== "pending") {
            return res.status(400).json({
                success: false,
                message: "Only pending applications can be withdrawn",
            });
        }

        // Also drop the employer's "X applied" notice: it would point at an application that no longer exists
        await Promise.all([
            application.deleteOne(),
            NotificationModel.deleteMany({ application: application._id }),
        ]);
        return res.status(200).json({ success: true, message: "Application withdrawn" });
    } catch (err) {
        console.error("WithdrawApplication Error:", err);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

/** One aggregate for the employer dashboard instead of one request per job. */
const GetEmployerStats = async (req: AuthRequest, res: Response) => {
    try {
        const employerId = new mongoose.Types.ObjectId(req.user!._id);
        const now = new Date();

        // Filter applications by this employer's job ids (uses the job index) instead of
        // $lookup-joining every application in the database and filtering afterwards.
        const jobIds = (await JobModel.find({ employer: employerId }).select("_id").lean()).map((j) => j._id);

        const [jobCounts, applicationCounts, perJob] = await Promise.all([
            JobModel.aggregate<{ _id: null; total: number; active: number; closed: number; expired: number }>([
                { $match: { employer: employerId } },
                {
                    $group: {
                        _id: null,
                        total: { $sum: 1 },
                        active: {
                            $sum: { $cond: [{ $and: [{ $eq: ["$status", "active"] }, { $gte: ["$expireAt", now] }] }, 1, 0] },
                        },
                        closed: { $sum: { $cond: [{ $eq: ["$status", "closed"] }, 1, 0] } },
                        expired: {
                            $sum: { $cond: [{ $and: [{ $eq: ["$status", "active"] }, { $lt: ["$expireAt", now] }] }, 1, 0] },
                        },
                    },
                },
            ]),
            ApplicationModel.aggregate<{ _id: string; count: number }>([
                { $match: { job: { $in: jobIds } } },
                { $group: { _id: "$status", count: { $sum: 1 } } },
            ]),
            ApplicationModel.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
                { $match: { job: { $in: jobIds } } },
                { $group: { _id: "$job", count: { $sum: 1 } } },
            ]),
        ]);

        const byStatus = { pending: 0, reviewed: 0, rejected: 0, accepted: 0 };
        let totalApplications = 0;
        for (const row of applicationCounts) {
            if (row._id in byStatus) byStatus[row._id as keyof typeof byStatus] = row.count;
            totalApplications += row.count;
        }

        const applicantsPerJob: Record<string, number> = {};
        for (const row of perJob) applicantsPerJob[row._id.toString()] = row.count;

        const jobs = jobCounts[0] || { total: 0, active: 0, closed: 0, expired: 0 };
        return res.status(200).json({
            success: true,
            stats: {
                jobs: { total: jobs.total, active: jobs.active, closed: jobs.closed, expired: jobs.expired },
                applications: { total: totalApplications, ...byStatus },
                applicantsPerJob,
            },
        });
    } catch (err) {
        console.error("GetEmployerStats Error:", err);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

export {
    ApplyToJob,
    GetMyApplications,
    GetJobApplicants,
    UpdateApplicationStatus,
    WithdrawApplication,
    GetEmployerStats,
};
