import { Response } from "express";
import mongoose from "mongoose";
import ApplicationModel from "../models/ApplicationModel";
import JobModel from "../models/JobModel";
import { AuthRequest } from "../middlewares/AuthMiddleware";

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
                "username fullname email phone location jobTitle skills domain bio linkedinUrl portfolioUrl"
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

        application.status = status as (typeof allowed)[number];
        await application.save();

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

export { ApplyToJob, GetMyApplications, GetJobApplicants, UpdateApplicationStatus };
