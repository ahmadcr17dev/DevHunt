import mongoose from "mongoose";
import JobModel from "../models/JobModel";
import ApplicationModel from "../models/ApplicationModel";
import NotificationModel from "../models/NotificationModel";
import UserModel from "../models/UserModel";

type Id = mongoose.Types.ObjectId | string;

/**
 * Delete jobs and everything that points at them: their applications,
 * their notifications and every saved copy on job seekers' accounts.
 */
export const deleteJobsCascade = async (jobIds: Id[]) => {
    if (jobIds.length === 0) return;
    await Promise.all([
        JobModel.deleteMany({ _id: { $in: jobIds } }),
        ApplicationModel.deleteMany({ job: { $in: jobIds } }),
        NotificationModel.deleteMany({ job: { $in: jobIds } }),
        UserModel.updateMany({ savedJobs: { $in: jobIds } }, { $pull: { savedJobs: { $in: jobIds } } }),
    ]);
};

/**
 * Delete a user and everything that belongs to them.
 * Employers: their jobs (with the job cascade above).
 * Job seekers: their applications, and the "X applied" notifications those created.
 */
export const deleteUserCascade = async (userId: Id, role: "jobseeker" | "employer") => {
    if (role === "employer") {
        const jobs = await JobModel.find({ employer: userId }).select("_id");
        await deleteJobsCascade(jobs.map((j) => j._id));
    } else {
        const applications = await ApplicationModel.find({ applicant: userId }).select("_id");
        const applicationIds = applications.map((a) => a._id);
        await Promise.all([
            ApplicationModel.deleteMany({ _id: { $in: applicationIds } }),
            NotificationModel.deleteMany({ application: { $in: applicationIds } }),
        ]);
    }

    await Promise.all([NotificationModel.deleteMany({ user: userId }), UserModel.deleteOne({ _id: userId })]);
};
