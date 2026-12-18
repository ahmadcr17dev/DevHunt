import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { NavLink } from "react-router-dom";
import { FiAlertCircle, FiBriefcase, FiClock, FiEdit2, FiMapPin, FiPlus, FiRefreshCw, FiTrash2, FiUsers } from "react-icons/fi";
import { API } from "../config/api";
import { useToast } from "../context/useToast";
import { useAuth } from "../context/AuthContext";
import ConfirmDialog from "./ConfirmDialog";
import PageHeader from "./ui/PageHeader";
import EmptyState from "./ui/EmptyState";
import StatusBadge from "./ui/StatusBadge";
import { formatSalary, isJobOpen, type Job } from "../constants/job";
import { JOB_STATE_META, jobState } from "../constants/status";
import { categoryIcon } from "../constants/categoryIcons";
import { timeAgo } from "../utils/format";

const PRIMARY_LINK =
    "inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-card transition-colors hover:bg-accent-hover";

const JobsOverview = () => {
    const toast = useToast();
    const { user } = useAuth();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [applicants, setApplicants] = useState<Record<string, number>>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState<Job | null>(null);
    const [deleting, setDeleting] = useState(false);

    const fetchJobs = useCallback(
        () =>
            Promise.all([
                axios.get(API.getMyJobs, { withCredentials: true }),
                axios.get(API.employerStats, { withCredentials: true }),
            ])
                .then(([jobsRes, statsRes]) => {
                    setJobs(jobsRes.data.jobs || []);
                    setApplicants(statsRes.data?.stats?.applicantsPerJob || {});
                    setError(false);
                })
                .catch(() => setError(true))
                .finally(() => setLoading(false)),
        []
    );

    useEffect(() => {
        void fetchJobs();
    }, [fetchJobs]);

    const confirmDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await axios.delete(`${API.deleteJob}/${deleteTarget._id}`, { withCredentials: true });
            setJobs((prev) => prev.filter((j) => j._id !== deleteTarget._id));
            toast.success("Job deleted");
            setDeleteTarget(null);
        } catch {
            toast.error("Could not delete the job. Try again.");
        } finally {
            setDeleting(false);
        }
    };

    const open = jobs.filter(isJobOpen).length;
    const totalApplicants = Object.values(applicants).reduce((a, b) => a + b, 0);
    const firstName = user?.fullname?.split(" ")[0];

    return (
        <>
            <PageHeader
                eyebrow={firstName ? `Welcome back, ${firstName}` : "Dashboard"}
                title="Your job listings"
                description="See how each listing is doing and jump to its applicants."
                actions={
                    <NavLink to="/employer/createjob" className={PRIMARY_LINK}>
                        <FiPlus size={16} aria-hidden="true" />
                        Post a job
                    </NavLink>
                }
            >
                {!loading && !error && jobs.length > 0 && (
                    <dl className="mt-6 grid grid-cols-3 gap-2 sm:max-w-lg">
                        {[
                            { label: "Listings", value: jobs.length },
                            { label: "Open", value: open },
                            { label: "Applicants", value: totalApplicants },
                        ].map((t) => (
                            <div key={t.label} className="rounded-xl border border-border bg-surface px-4 py-3">
                                <dt className="text-xs font-medium text-muted">{t.label}</dt>
                                <dd className="mt-1 font-display text-2xl font-semibold tabular-nums text-ink">{t.value}</dd>
                            </div>
                        ))}
                    </dl>
                )}
            </PageHeader>

            <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                {loading ? (
                    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3" aria-hidden="true">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="h-52 animate-pulse rounded-2xl border border-border bg-surface" />
                        ))}
                    </div>
                ) : error ? (
                    <EmptyState
                        tone="error"
                        icon={FiAlertCircle}
                        title="We couldn't load your jobs"
                        description="Check your connection and try again."
                        action={
                            <button
                                type="button"
                                onClick={() => {
                                    setLoading(true);
                                    void fetchJobs();
                                }}
                                className="inline-flex items-center gap-2 rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-bg cursor-pointer"
                            >
                                <FiRefreshCw size={15} aria-hidden="true" />
                                Try again
                            </button>
                        }
                    />
                ) : jobs.length === 0 ? (
                    <EmptyState
                        icon={FiBriefcase}
                        title="Post your first job"
                        description="It takes about five minutes. Developers can find and apply to it right away."
                        action={
                            <NavLink to="/employer/createjob" className={PRIMARY_LINK}>
                                <FiPlus size={16} aria-hidden="true" />
                                Post a job
                            </NavLink>
                        }
                    />
                ) : (
                    <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {jobs.map((job) => (
                            <li key={job._id} className="flex">
                                <OverviewCard
                                    job={job}
                                    applicants={applicants[job._id] ?? 0}
                                    onDelete={() => setDeleteTarget(job)}
                                />
                            </li>
                        ))}
                    </ul>
                )}
            </div>

            <ConfirmDialog
                open={!!deleteTarget}
                tone="danger"
                title="Delete this job?"
                message={
                    <>
                        <span className="font-medium text-ink">{deleteTarget?.jobTitle}</span> and all of its applications
                        will be removed for good. This can&apos;t be undone.
                    </>
                }
                confirmLabel="Delete job"
                busy={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </>
    );
};

const ICON_BUTTON =
    "inline-flex size-9 items-center justify-center rounded-lg text-muted transition-colors cursor-pointer";

const OverviewCard = ({ job, applicants, onDelete }: { job: Job; applicants: number; onDelete: () => void }) => {
    const state = JOB_STATE_META[jobState(job)];
    const Icon = categoryIcon(job.jobCategory);
    const hasSalary = job.minSalary > 0 || job.maxSalary > 0;

    return (
        <article className="flex w-full flex-col rounded-2xl border border-border bg-surface shadow-card transition-shadow hover:shadow-raised">
            <div className="flex-1 p-5">
                <div className="flex items-start justify-between gap-3">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                        <Icon size={18} aria-hidden="true" />
                    </span>
                    <StatusBadge label={state.label} badge={state.badge} dot={state.dot} />
                </div>

                <h2 className="mt-4 line-clamp-2 font-display text-base font-semibold leading-snug text-ink" title={job.jobTitle}>
                    {job.jobTitle}
                </h2>

                <div className="mt-3 space-y-1.5 text-sm text-muted">
                    <p className="flex items-center gap-2">
                        <FiMapPin size={14} className="shrink-0" aria-hidden="true" />
                        <span className="truncate">
                            {job.jobLocation} · {job.jobLocationType}
                        </span>
                    </p>
                    <p className="flex items-center gap-2">
                        <FiClock size={14} className="shrink-0" aria-hidden="true" />
                        {job.jobType} · Posted {timeAgo(job.createdAt)}
                    </p>
                    {hasSalary && (
                        <p className="font-medium text-ink">
                            {formatSalary(job.minSalary, job.maxSalary, job.salaryCurrency || "", job.salaryType)}
                        </p>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-1 border-t border-border px-3 py-2">
                <NavLink
                    to={`/employer/jobs/${job._id}/applicants`}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-accent-soft hover:text-accent"
                >
                    <FiUsers size={15} aria-hidden="true" />
                    {applicants} {applicants === 1 ? "applicant" : "applicants"}
                </NavLink>
                <NavLink
                    to={`/employer/updatejob/${job._id}`}
                    aria-label={`Edit ${job.jobTitle}`}
                    title="Edit job"
                    className={`${ICON_BUTTON} ml-auto hover:bg-bg hover:text-ink`}
                >
                    <FiEdit2 size={15} aria-hidden="true" />
                </NavLink>
                <button
                    type="button"
                    onClick={onDelete}
                    aria-label={`Delete ${job.jobTitle}`}
                    title="Delete job"
                    className={`${ICON_BUTTON} hover:bg-danger-soft hover:text-danger`}
                >
                    <FiTrash2 size={15} aria-hidden="true" />
                </button>
            </div>
        </article>
    );
};

export default JobsOverview;
