import { isCategory, type Job, type JobType, type LocationType, type SalaryType } from "./job";

export interface JobFormValues {
    jobTitle: string;
    companyName: string;
    companyLocation: string;
    jobType: JobType;
    jobLocation: string;
    jobLocationType: LocationType;
    jobDescription: string;
    jobResponsibilities: string;
    jobRequirements: string;
    jobSkills: string;
    jobCategory: string;
    minSalary: string;
    maxSalary: string;
    salaryCurrency: string;
    salaryType: SalaryType;
    /** yyyy-mm-dd, local date */
    expireAt: string;
}

/** Payload accepted by POST /createjob and PATCH /updatejob/:id */
export type JobPayload = Omit<JobFormValues, "jobSkills" | "minSalary" | "maxSalary" | "expireAt"> & {
    jobSkills: string[];
    minSalary: number;
    maxSalary: number;
    expireAt: string;
};

export interface FieldError {
    field: string;
    message: string;
}

export const EMPTY_JOB_FORM: JobFormValues = {
    jobTitle: "",
    companyName: "",
    companyLocation: "",
    jobType: "Full Time",
    jobLocation: "",
    jobLocationType: "Onsite",
    jobDescription: "",
    jobResponsibilities: "",
    jobRequirements: "",
    jobSkills: "",
    jobCategory: "",
    minSalary: "",
    maxSalary: "",
    salaryCurrency: "USD",
    salaryType: "Monthly",
    expireAt: "",
};

/** Local yyyy-mm-dd (toISOString would shift the day in non-UTC timezones). */
export const toLocalDateInput = (d: Date) => {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};

export const jobToFormValues = (job: Job): JobFormValues => ({
    jobTitle: job.jobTitle || "",
    companyName: job.companyName || "",
    companyLocation: job.companyLocation || "",
    jobType: job.jobType || "Full Time",
    jobLocation: job.jobLocation || "",
    jobLocationType: job.jobLocationType || "Onsite",
    jobDescription: job.jobDescription || "",
    jobResponsibilities: job.jobResponsibilities || "",
    jobRequirements: job.jobRequirements || "",
    jobSkills: Array.isArray(job.jobSkills) ? job.jobSkills.join(", ") : "",
    // A pre-IT-only category isn't in the list: leave it blank so the employer picks a valid one
    jobCategory: isCategory(job.jobCategory) ? job.jobCategory : "",
    minSalary: String(job.minSalary ?? ""),
    maxSalary: String(job.maxSalary ?? ""),
    salaryCurrency: job.salaryCurrency || "USD",
    salaryType: job.salaryType || "Monthly",
    expireAt: job.expireAt ? toLocalDateInput(new Date(job.expireAt)) : "",
});
