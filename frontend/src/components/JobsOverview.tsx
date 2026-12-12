import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { NavLink, useNavigate } from "react-router-dom";
import { FiAlertCircle, FiBriefcase, FiClock, FiEdit2, FiMapPin, FiPlus, FiRefreshCw, FiTrash2, FiUsers } from "react-icons/fi";
import { API } from "../config/api";
import { useToast } from "../context/useToast";
import { useAuth } from "../context/AuthContext";
import ConfirmDialog from "./ConfirmDialog";
import { formatDate, formatSalary, isJobOpen, type Job } from "../constants/job";

const JobsOverview = () => {
    const toast = useToast();
    const { user } = useAuth();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [applicants, setApplicants] = useState<Record<string, number>>({});
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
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
                    setError(null);
                })
                .catch(() => setError("Failed to load your jobs."))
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
            toast.error("Failed to delete job");
        } finally {
            setDeleting(false);
        }
    };

    const active = jobs.filter(isJobOpen).length;
    const totalApplicants = Object.values(applicants).reduce((a, b) => a + b, 0);

    return (
        <div className="min-h-screen bg-bg">
            <div className="border-b border-border bg-surface">
                <div className="mx-auto flex max-w-6xl flex-wrap items-end justify-between gap-4 px-4 py-8 sm:px-6 sm:py-10">
                    <div>
                        <p className="text-sm font-medium text-accent">
                            Welcome back{user?.fullname ? `, ${user.fullname.split(" ")[0]}` : ""}
                        </p>
                        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                            Your Job Listings
                        </h1>
                    </div>
                    <NavLink
                        to="/employer/createjob"
                        className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
                    >
                        <FiPlus size={16} />
                        Post a job
                    </NavLink>
                </div>
            </div>

            <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
                {loading ? (
                    <div className="grid animate-pulse gap-4 md:grid-cols-2 xl:grid-cols-3">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="h-44 rounded-2xl bg-border/70" />
                        ))}
                    </div>
                ) : (
                    <>
                        {error && (
                            <div className="mb-6 flex items-center gap-3 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
                                <FiAlertCircle size={18} className="shrink-0" />
                                <span>{error}</span>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setLoading(true);
                                        void fetchJobs();
                                    }}
                                    className="ml-auto inline-flex items-center gap-1.5 font-semibold hover:underline cursor-pointer"
                                >
                                    <FiRefreshCw size={14} />
                                    Retry
                                </button>
                            </div>
                        )}

                        <div className="mb-8 grid grid-cols-3 gap-3">
                            {[
                                { label: "Total jobs", value: jobs.length },
                                { label: "Open", value: active },
                                { label: "Applicants", value: totalApplicants },
                            ].map((t) => (
                                <div key={t.label} className="rounded-xl border border-border bg-surface px-4 py-4">
                                    <p className="text-xs font-medium text-muted">{t.label}</p>
                                    <p className="mt-1 font-display text-2xl font-semibold tabular-nums text-ink sm:text-3xl">
                                        {t.value}
                                    </p>
                                </div>
                            ))}
                        </div>

                        {jobs.length === 0 ? (
                            <div className="rounded-2xl border border-dashed border-border bg-surface px-6 py-16 text-center">
                                <FiBriefcase className="mx-auto mb-4 text-muted" size={40} />
                                <h3 className="font-display text-xl font-semibold text-ink">No Jobs Posted Yet</h3>
                                <p className="mt-2 text-sm text-muted">Create your first listing to start receiving applicants.</p>
                                <NavLink
                                    to="/employer/createjob"
                                    className="mt-6 inline-block rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
                                >
                                    Post a job
                                </NavLink>
                            </div>
                        ) : (
                            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                                {jobs.map((job) => (
                                    <OverviewCard
                                        key={job._id}
                                        job={job}
                                        applicants={applicants[job._id] ?? 0}
                                        onDelete={() => setDeleteTarget(job)}
                                    />
                                ))}
                            </div>
                        )}
                    </>
                )}
            </div>

            <ConfirmDialog
                open={!!deleteTarget}
                title="Delete this job?"
                message={
                    <>
                        <span className="font-medium text-ink">{deleteTarget?.jobTitle}</span> and all of its
                        applications will be permanently removed.
                    </>
                }
                confirmLabel="Delete"
                busy={deleting}
                onConfirm={confirmDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </div>
    );
};

const OverviewCard = ({ job, applicants, onDelete }: { job: Job; applicants: number; onDelete: () => void }) => {
    const navigate = useNavigate();
    const open = isJobOpen(job);
    const statusLabel = open ? "Open" : job.status === "closed" ? "Closed" : "Expired";

    return (
        <article className="flex flex-col rounded-2xl border border-border bg-surface transition-shadow hover:shadow-[0_8px_24px_rgba(5,150,105,0.08)]">
            <div className="flex-1 p-5">
                <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                        <h3 className="truncate font-display text-base font-semibold text-ink" title={job.jobTitle}>
                            {job.jobTitle}
                        </h3>
                        <p className="truncate text-sm text-muted" title={job.companyName}>
                            {job.companyName}
                        </p>
                    </div>
                    <span
                        className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            open
                                ? "border-accent/30 bg-accent-soft text-accent"
                                : "border-warning/30 bg-warning/10 text-warning"
                        }`}
                    >
                        {statusLabel}
                    </span>
                </div>

                <div className="mt-4 space-y-1.5 text-sm text-muted">
                    <p className="flex items-center gap-2">
                        <FiMapPin size={14} className="shrink-0" />
                        <span className="truncate">
                            {job.jobLocation} · {job.jobLocationType}
                        </span>
                    </p>
                    <p className="flex items-center gap-2">
                        <FiClock size={14} className="shrink-0" />
                        {job.jobType} · Posted {formatDate(job.createdAt)}
                    </p>
                    {(job.minSalary > 0 || job.maxSalary > 0) && (
                        <p className="font-medium text-success">
                            {formatSalary(job.minSalary, job.maxSalary, job.salaryCurrency || "", job.salaryType)}
                        </p>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-1 border-t border-border px-3 py-2">
                <button
                    type="button"
                    onClick={() => navigate(`/employer/jobs/${job._id}/applicants`)}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-medium text-ink transition-colors hover:bg-accent-soft hover:text-accent cursor-pointer"
                >
                    <FiUsers size={14} />
                    {applicants} applicant{applicants === 1 ? "" : "s"}
                </button>
                <button
                    type="button"
                    onClick={() => navigate(`/employer/updatejob/${job._id}`)}
                    aria-label={`Edit ${job.jobTitle}`}
                    title="Edit job"
                    className="ml-auto rounded-lg p-2 text-muted transition-colors hover:bg-bg hover:text-ink cursor-pointer"
                >
                    <FiEdit2 size={14} />
                </button>
                <button
                    type="button"
                    onClick={onDelete}
                    aria-label={`Delete ${job.jobTitle}`}
                    title="Delete job"
                    className="rounded-lg p-2 text-muted transition-colors hover:bg-warning/10 hover:text-warning cursor-pointer"
                >
                    <FiTrash2 size={14} />
                </button>
            </div>
        </article>
    );
};

export default JobsOverview;
