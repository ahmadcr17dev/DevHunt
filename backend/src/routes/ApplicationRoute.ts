import express from "express";
import {
    ApplyToJob,
    GetMyApplications,
    GetJobApplicants,
    UpdateApplicationStatus,
    WithdrawApplication,
    GetEmployerStats,
} from "../controllers/ApplicationController";
import { Protect, EmployerOnly, JobSeekerOnly } from "../middlewares/AuthMiddleware";
import { applyLimit } from "../middlewares/limiters";

const ApplicationRouter = express.Router();

ApplicationRouter.post("/apply/:jobId", Protect, JobSeekerOnly, applyLimit, ApplyToJob);
ApplicationRouter.get("/my", Protect, JobSeekerOnly, GetMyApplications);
ApplicationRouter.delete("/:applicationId", Protect, JobSeekerOnly, WithdrawApplication);

ApplicationRouter.get("/employer/stats", Protect, EmployerOnly, GetEmployerStats);
ApplicationRouter.get("/job/:jobId", Protect, EmployerOnly, GetJobApplicants);
ApplicationRouter.patch("/:applicationId/status", Protect, EmployerOnly, UpdateApplicationStatus);

export default ApplicationRouter;
