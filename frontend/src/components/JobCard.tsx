import { FiClock, FiMapPin } from "react-icons/fi";
import { formatDate, formatSalary, isJobOpen, type Job } from "../constants/job";
import SaveJobButton from "./SaveJobButton";

const JobCard = ({ job, onOpen }: { job: Job; onOpen: () => void }) => {
    const open = isJobOpen(job);

    return (
        <article
            role="button"
            tabIndex={0}
            onClick={onOpen}
            onKeyDown={(e) => {
                if (e.target !== e.currentTarget) return;
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onOpen();
                }
            }}
            className="group cursor-pointer rounded-2xl border border-border bg-surface p-5 transition-all duration-200 hover:border-accent/40 hover:shadow-[0_8px_24px_rgba(14,124,123,0.08)] sm:p-6"
        >
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-semibold text-ink transition-colors group-hover:text-accent">
                            {job.jobTitle}
                        </h3>
                        <span className="rounded-md border border-border bg-bg px-2 py-0.5 text-xs font-medium text-muted">
                            {job.jobType}
                        </span>
                        {!open && (
                            <span className="rounded-md border border-warning/30 bg-warning/10 px-2 py-0.5 text-xs font-medium text-warning">
                                No longer accepting applications
                            </span>
                        )}
                    </div>

                    <p className="text-sm font-medium text-ink/80">{job.companyName}</p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-muted">
                        <span className="inline-flex items-center gap-1">
                            <FiMapPin size={12} />
                            {job.jobLocation}
                        </span>
                        <span className="rounded-md border border-accent/20 bg-accent-soft px-2 py-0.5 font-medium text-accent">
                            {job.jobLocationType}
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <FiClock size={12} />
                            {formatDate(job.createdAt)}
                        </span>
                        {job.jobCategory && <span>{job.jobCategory}</span>}
                    </div>

                    {(job.minSalary > 0 || job.maxSalary > 0) && (
                        <p className="mt-3 text-sm font-semibold text-success">
                            {formatSalary(job.minSalary, job.maxSalary, job.salaryCurrency || "", job.salaryType)}
                        </p>
                    )}

                    {job.jobSkills?.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1.5">
                            {job.jobSkills.slice(0, 4).map((skill) => (
                                <span key={skill} className="rounded-md bg-bg px-2 py-1 text-xs text-muted">
                                    {skill}
                                </span>
                            ))}
                            {job.jobSkills.length > 4 && (
                                <span className="text-xs text-muted">+{job.jobSkills.length - 4}</span>
                            )}
                        </div>
                    )}
                </div>

                <div className="flex shrink-0 items-center gap-2">
                    <SaveJobButton jobId={job._id} />
                    <button
                        type="button"
                        onClick={(e) => {
                            e.stopPropagation();
                            onOpen();
                        }}
                        className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-accent-hover cursor-pointer"
                    >
                        View job
                    </button>
                </div>
            </div>
        </article>
    );
};

export default JobCard;
