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

/**
 * DevHunt is for IT jobs only: these are the job categories and the profile domains.
 * The API accepts nothing else. Keep in step with backend/src/constants/categories.ts.
 */
export const CATEGORIES = [
    "Frontend Development",
    "Backend Development",
    "Full Stack Development",
    "Mobile App Development",
    "DevOps & Cloud",
    "Data Science & AI",
    "Data Engineering & Analytics",
    "Cybersecurity",
    "QA & Testing",
    "UI/UX Design",
    "Game Development",
    "Embedded Systems & IoT",
    "Database Administration",
    "Networking & IT Support",
    "IT Project Management",
] as const;

export type Category = (typeof CATEGORIES)[number];

/** False for anything else, including categories saved before the list was IT-only. */
export const isCategory = (value: unknown): value is Category =>
    typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);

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
    employer?: string | { _id: string; fullname?: string; companyName?: string };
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
