import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { FiClock, FiMapPin } from "react-icons/fi";
import { formatSalary, isJobOpen, type Job } from "../constants/job";
import { categoryIcon } from "../constants/categoryIcons";
import { daysUntil, timeAgo } from "../utils/format";
import SaveJobButton from "./SaveJobButton";

/**
 * A job in a list. The title is the one real link, stretched over the whole card,
 * so the card is clickable without nesting the save button inside another control.
 */
const JobCard = ({ job }: { job: Job }) => {
    const open = isJobOpen(job);
    const Icon = categoryIcon(job.jobCategory);
    const daysLeft = daysUntil(job.expireAt);
    const hasSalary = job.minSalary > 0 || job.maxSalary > 0;

    return (
        <article
            className={`group relative rounded-2xl border bg-surface p-5 shadow-card transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-raised sm:p-6 ${
                open ? "border-border" : "border-border/70 opacity-80"
            }`}
        >
            <div className="flex gap-4">
                <span className="hidden size-12 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent sm:flex">
                    <Icon size={20} aria-hidden="true" />
                </span>

                <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                            <h3 className="font-display text-lg font-semibold leading-snug text-ink">
                                <NavLink
                                    to={`/jobdetail/${job._id}`}
                                    state={{ job }}
                                    className="stretched-link rounded-md transition-colors group-hover:text-accent"
                                >
                                    {job.jobTitle}
                                </NavLink>
                            </h3>
                            <p className="mt-0.5 text-sm font-medium text-ink/75">{job.companyName}</p>
                        </div>
                        {/* Above the stretched link so it stays clickable on its own */}
                        <div className="relative z-10 shrink-0">
                            <SaveJobButton jobId={job._id} />
                        </div>
                    </div>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                            <FiMapPin size={12} aria-hidden="true" />
                            {job.jobLocation}
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <FiClock size={12} aria-hidden="true" />
                            {timeAgo(job.createdAt)}
                        </span>
                        {open && daysLeft <= 7 && (
                            <span className="font-medium text-warning">
                                Closes {daysLeft <= 1 ? "today" : `in ${daysLeft} days`}
                            </span>
                        )}
                    </div>

                    <div className="mt-4 flex flex-wrap items-center gap-1.5">
                        <Tag tone="accent">{job.jobLocationType}</Tag>
                        <Tag>{job.jobType}</Tag>
                        {job.jobCategory && <Tag>{job.jobCategory}</Tag>}
                        {!open && <Tag tone="warning">No longer accepting applications</Tag>}
                    </div>

                    {(hasSalary || job.jobSkills?.length > 0) && (
                        <div className="mt-4 flex flex-col gap-3 border-t border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
                            {hasSalary && (
                                <p className="text-sm font-semibold text-ink">
                                    {formatSalary(job.minSalary, job.maxSalary, job.salaryCurrency || "", job.salaryType)}
                                </p>
                            )}
                            {job.jobSkills?.length > 0 && (
                                <p className="truncate text-xs text-muted">
                                    {job.jobSkills.slice(0, 4).join(" · ")}
                                    {job.jobSkills.length > 4 && ` +${job.jobSkills.length - 4}`}
                                </p>
                            )}
                        </div>
                    )}
                </div>
            </div>
        </article>
    );
};

const Tag = ({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "accent" | "warning" }) => (
    <span
        className={`rounded-md px-2 py-0.5 text-xs font-medium ${
            tone === "accent"
                ? "bg-accent-soft text-accent"
                : tone === "warning"
                  ? "bg-amber-50 text-amber-800"
                  : "bg-bg text-muted ring-1 ring-inset ring-border"
        }`}
    >
        {children}
    </span>
);

export default JobCard;
