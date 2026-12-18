/**
 * DevHunt is for IT jobs only. These are the only accepted job categories and
 * profile domains. Keep in step with frontend/src/constants/job.ts (IT_CATEGORIES).
 *
 * Checked when a job or profile is saved through the API, not as a schema enum:
 * jobs saved before this list existed may carry an older category, and an enum
 * would stop their owners from even closing them.
 */
export const IT_CATEGORIES = [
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

export type ITCategory = (typeof IT_CATEGORIES)[number];

export const isITCategory = (value: unknown): value is ITCategory =>
    typeof value === "string" && (IT_CATEGORIES as readonly string[]).includes(value);
