import express from "express";
import {
    ApplyToJob,
    GetMyApplications,
    GetJobApplicants,
    UpdateApplicationStatus,
} from "../controllers/ApplicationController";
import { Protect, EmployerOnly } from "../middlewares/AuthMiddleware";

const ApplicationRouter = express.Router();

ApplicationRouter.post("/apply/:jobId", Protect, ApplyToJob);
ApplicationRouter.get("/my", Protect, GetMyApplications);
ApplicationRouter.get("/job/:jobId", Protect, EmployerOnly, GetJobApplicants);
ApplicationRouter.patch(
    "/:applicationId/status",
    Protect,
    EmployerOnly,
    UpdateApplicationStatus
);

export default ApplicationRouter;
