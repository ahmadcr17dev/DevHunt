export const JOB_TYPES = [
    "Full Time",
    "Part Time",
    "Contract",
    "Internship",
    "Temporary",
    "Fresher",
] as const;

export const LOCATION_TYPES = ["Remote", "Onsite", "Hybrid"] as const;

export const SALARY_TYPES = ["Hourly", "Monthly", "Yearly"] as const;

export const CATEGORIES = [
    "Information Technology",
    "Design & Creative",
    "Marketing & Sales",
    "Business & Management",
    "Finance & Admin",
    "Healthcare",
    "Education",
    "Engineering",
] as const;

export const SORT_OPTIONS = [
    { value: "newest", label: "Newest first" },
    { value: "salary", label: "Highest salary" },
    { value: "oldest", label: "Oldest first" },
] as const;

export type JobType = (typeof JOB_TYPES)[number];
export type LocationType = (typeof LOCATION_TYPES)[number];
export type SalaryType = (typeof SALARY_TYPES)[number];

export interface Job {
    _id: string;
    jobTitle: string;
    companyName: string;
    companyLocation: string;
    jobLocation: string;
    jobType: JobType;
    jobLocationType: LocationType;
    jobCategory: string;
    jobDescription?: string;
    jobResponsibilities?: string;
    jobRequirements?: string;
    minSalary: number;
    maxSalary: number;
    salaryCurrency: string;
    salaryType: SalaryType;
    expireAt: string;
    jobSkills: string[];
    status: "active" | "closed";
    createdAt: string;
    updatedAt?: string;
    employer?: string | { _id: string; username?: string; fullname?: string; companyName?: string };
}

export const formatSalary = (min: number, max: number, currency: string, salaryType: string) =>
    `${currency} ${min.toLocaleString()}–${max.toLocaleString()} / ${salaryType.toLowerCase()}`;

export const formatDate = (date: string) =>
    new Date(date).toLocaleDateString(undefined, {
        month: "short",
        day: "numeric",
        year: "numeric",
    });

export const isJobOpen = (job: Pick<Job, "status" | "expireAt">) =>
    job.status === "active" && new Date(job.expireAt).getTime() >= Date.now();
