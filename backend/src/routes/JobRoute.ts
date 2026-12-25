import express from "express";
import {
    CreateJob,
    DeleteJob,
    GetAllJobs,
    GetJobsByID,
    GetMyJobs,
    GetSavedJobs,
    SaveJob,
    ToggleJobStatus,
    UnsaveJob,
    UpdateJob,
} from "../controllers/JobController";
import { Protect, EmployerOnly, JobSeekerOnly } from "../middlewares/AuthMiddleware";
import { createJobLimit, searchLimit } from "../middlewares/limiters";

const JobRouter = express.Router();

// public
JobRouter.get("/getalljobs", searchLimit, GetAllJobs);
JobRouter.get("/getjobsbyid/:id", GetJobsByID);

// employer
JobRouter.post("/createjob", Protect, EmployerOnly, createJobLimit, CreateJob);
JobRouter.get("/getmyjobs", Protect, EmployerOnly, GetMyJobs);
JobRouter.patch("/updatejob/:id", Protect, EmployerOnly, UpdateJob);
JobRouter.delete("/deletejob/:id", Protect, EmployerOnly, DeleteJob);
JobRouter.patch("/togglejobstatus/:id", Protect, EmployerOnly, ToggleJobStatus);

// job seeker: saved jobs
JobRouter.get("/saved", Protect, JobSeekerOnly, GetSavedJobs);
JobRouter.post("/:id/save", Protect, JobSeekerOnly, SaveJob);
JobRouter.delete("/:id/save", Protect, JobSeekerOnly, UnsaveJob);

export default JobRouter;
