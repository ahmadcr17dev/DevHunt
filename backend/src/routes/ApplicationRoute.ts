import express from "express";
import {
    ApplyToJob,
    GetMyApplications,
    GetJobApplicants,
} from "../controllers/ApplicationController";
import { Protect, EmployerOnly } from "../middlewares/AuthMiddleware";

const ApplicationRouter = express.Router();

ApplicationRouter.post("/apply/:jobId", Protect, ApplyToJob);
ApplicationRouter.get("/my", Protect, GetMyApplications);
ApplicationRouter.get("/job/:jobId", Protect, EmployerOnly, GetJobApplicants);

export default ApplicationRouter;
