import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { NavLink } from "react-router-dom";
import { FiAlertCircle, FiBriefcase, FiEdit2, FiMapPin, FiPlus, FiSearch, FiTrash2, FiUsers } from "react-icons/fi";
import { API } from "../config/api";
import { useToast } from "../context/useToast";
import ConfirmDialog from "./ConfirmDialog";
import PageHeader from "./ui/PageHeader";
import EmptyState from "./ui/EmptyState";
import StatusBadge from "./ui/StatusBadge";
import { formatDate, type Job } from "../constants/job";
import { JOB_STATE_META, jobState, type JobState } from "../constants/status";

const STATE_FILTERS: { value: "all" | JobState; label: string }[] = [
    { value: "all", label: "All" },
    { value: "open", label: "Open" },
    { value: "closed", label: "Closed" },
    { value: "expired", label: "Expired" },
];

const ICON_BUTTON = "inline-flex size-9 items-center justify-center rounded-lg text-muted transition-colors cursor-pointer";

const UpdateJobs = () => {
    const toast = useToast();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [search, setSearch] = useState("");
    const [stateFilter, setStateFilter] = useState<"all" | JobState>("all");
    const [jobToDelete, setJobToDelete] = useState<Job | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [togglingId, setTogglingId] = useState<string | null>(null);

    const fetchJobs = useCallback(
        () =>
            axios
                .get(API.getMyJobs, { withCredentials: true })
                .then((res) => setJobs(res.data.jobs || []))
                .catch(() => setError(true))
                .finally(() => setLoading(false)),
        []
    );

    useEffect(() => {
        void fetchJobs();
    }, [fetchJobs]);

    const handleDelete = async () => {
        if (!jobToDelete) return;
        setDeleting(true);
        try {
            await axios.delete(`${API.deleteJob}/${jobToDelete._id}`, { withCredentials: true });
            setJobs((prev) => prev.filter((j) => j._id !== jobToDelete._id));
            setJobToDelete(null);
            toast.success("Job deleted");
        } catch {
            toast.error("Could not delete the job. Try again.");
        } finally {
            setDeleting(false);
        }
    };

    const handleToggleStatus = async (job: Job) => {
        if (togglingId) return;
        const previous = job.status;
        const next = previous === "active" ? "closed" : "active";

        setTogglingId(job._id);
        setJobs((prev) => prev.map((j) => (j._id === job._id ? { ...j, status: next } : j)));
        try {
            await axios.patch(`${API.toggleJobStatus}/${job._id}`, {}, { withCredentials: true });
            toast.success(next === "active" ? "Job reopened" : "Job closed. Pending applicants were notified.");
        } catch {
            setJobs((prev) => prev.map((j) => (j._id === job._id ? { ...j, status: previous } : j)));
            toast.error("Could not update the job status");
        } finally {
            setTogglingId(null);
        }
    };

    const q = search.trim().toLowerCase();
    const filteredJobs = jobs.filter(
        (j) =>
            (stateFilter === "all" || jobState(j) === stateFilter) &&
            (!q || j.jobTitle.toLowerCase().includes(q) || j.companyName.toLowerCase().includes(q))
    );
    const countFor = (value: "all" | JobState) =>
        value === "all" ? jobs.length : jobs.filter((j) => jobState(j) === value).length;

    return (
        <>
            <PageHeader
                width="5xl"
                eyebrow="Listings"
                title="Manage jobs"
                description="Close a job to stop new applications, reopen it, or edit its details."
                actions={
                    <NavLink
                        to="/employer/createjob"
                        className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 text-sm font-semibold text-white shadow-card transition-colors hover:bg-accent-hover"
                    >
                        <FiPlus size={16} aria-hidden="true" />
                        Post a job
                    </NavLink>
                }
            />

            <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
                {!loading && !error && jobs.length > 0 && (
                    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-1 rounded-xl bg-surface p-1 ring-1 ring-border">
                            {STATE_FILTERS.map((f) => (
                                <button
                                    key={f.value}
                                    type="button"
                                    onClick={() => setStateFilter(f.value)}
                                    aria-pressed={stateFilter === f.value}
                                    className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                                        stateFilter === f.value ? "bg-ink text-white" : "text-muted hover:bg-bg hover:text-ink"
                                    }`}
                                >
                                    {f.label}
                                    <span className="ml-1.5 tabular-nums opacity-70">{countFor(f.value)}</span>
                                </button>
                            ))}
                        </div>
                        <label className="relative sm:w-72">
                            <span className="sr-only">Search your jobs</span>
                            <FiSearch size={15} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
                            <input
                                type="search"
                                placeholder="Search by title or company"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                className="w-full rounded-xl border border-border bg-surface py-2.5 pl-10 pr-4 text-sm text-ink outline-none transition-colors placeholder:text-muted/70 hover:border-ink/20 focus:border-accent"
                            />
                        </label>
                    </div>
                )}

                {loading ? (
                    <div className="space-y-2" aria-hidden="true">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="h-20 animate-pulse rounded-2xl border border-border bg-surface" />
                        ))}
                    </div>
                ) : error ? (
                    <EmptyState
                        tone="error"
                        icon={FiAlertCircle}
                        title="We couldn't load your jobs"
                        description="Check your connection and reload the page."
                    />
                ) : jobs.length === 0 ? (
                    <EmptyState
                        icon={FiBriefcase}
                        title="No jobs posted yet"
                        description="Jobs you post appear here, ready to edit, close or reopen."
                        action={
                            <NavLink
                                to="/employer/createjob"
                                className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
                            >
                                <FiPlus size={16} aria-hidden="true" />
                                Post a job
                            </NavLink>
                        }
                    />
                ) : filteredJobs.length === 0 ? (
                    <EmptyState
                        icon={FiSearch}
                        title="No jobs match"
                        description="Try another search term or status."
                        action={
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch("");
                                    setStateFilter("all");
                                }}
                                className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-bg cursor-pointer"
                            >
                                Show all jobs
                            </button>
                        }
                    />
                ) : (
                    <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-card">
                        <ul className="divide-y divide-border">
                            {filteredJobs.map((job) => {
                                const state = jobState(job);
                                const meta = JOB_STATE_META[state];
                                const busy = togglingId === job._id;
                                return (
                                    <li
                                        key={job._id}
                                        className="flex flex-col gap-4 px-5 py-4 transition-colors hover:bg-bg/60 md:flex-row md:items-center"
                                    >
                                        <div className="min-w-0 flex-1">
                                            <div className="flex flex-wrap items-center gap-2">
                                                <p className="truncate text-sm font-semibold text-ink">{job.jobTitle}</p>
                                                <StatusBadge label={meta.label} badge={meta.badge} dot={meta.dot} />
                                            </div>
                                            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-xs text-muted">
                                                <FiMapPin size={11} className="shrink-0" aria-hidden="true" />
                                                {job.jobLocation} · {job.jobLocationType} · {job.jobType}
                                            </p>
                                            <p className="mt-0.5 text-xs text-muted">
                                                Posted {formatDate(job.createdAt)} ·{" "}
                                                {state === "expired" ? "Expired" : "Closes"} {formatDate(job.expireAt)}
                                            </p>
                                        </div>

                                        <div className="flex items-center gap-1">
                                            {state === "expired" ? (
                                                <NavLink
                                                    to={`/employer/updatejob/${job._id}`}
                                                    className="mr-1 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-bg"
                                                >
                                                    Extend date
                                                </NavLink>
                                            ) : (
                                                <button
                                                    type="button"
                                                    onClick={() => handleToggleStatus(job)}
                                                    disabled={busy}
                                                    className="mr-1 min-w-20 rounded-lg border border-border px-3 py-1.5 text-xs font-semibold text-ink transition-colors hover:bg-bg cursor-pointer disabled:cursor-wait disabled:opacity-60"
                                                >
                                                    {state === "open" ? "Close" : "Reopen"}
                                                </button>
                                            )}
                                            <NavLink
                                                to={`/employer/jobs/${job._id}/applicants`}
                                                className={`${ICON_BUTTON} hover:bg-accent-soft hover:text-accent`}
                                                title="View applicants"
                                                aria-label={`View applicants for ${job.jobTitle}`}
                                            >
                                                <FiUsers size={15} aria-hidden="true" />
                                            </NavLink>
                                            <NavLink
                                                to={`/employer/updatejob/${job._id}`}
                                                className={`${ICON_BUTTON} hover:bg-bg hover:text-ink`}
                                                title="Edit job"
                                                aria-label={`Edit ${job.jobTitle}`}
                                            >
                                                <FiEdit2 size={15} aria-hidden="true" />
                                            </NavLink>
                                            <button
                                                type="button"
                                                onClick={() => setJobToDelete(job)}
                                                className={`${ICON_BUTTON} hover:bg-danger-soft hover:text-danger`}
                                                title="Delete job"
                                                aria-label={`Delete ${job.jobTitle}`}
                                            >
                                                <FiTrash2 size={15} aria-hidden="true" />
                                            </button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>

                        <p className="border-t border-border bg-bg/60 px-5 py-3 text-xs text-muted">
                            Showing {filteredJobs.length} of {jobs.length} jobs
                        </p>
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={!!jobToDelete}
                tone="danger"
                title="Delete this job?"
                message={
                    <>
                        <span className="font-medium text-ink">{jobToDelete?.jobTitle}</span> and all of its applications
                        will be removed for good. This can&apos;t be undone.
                    </>
                }
                confirmLabel="Delete job"
                busy={deleting}
                onConfirm={handleDelete}
                onCancel={() => setJobToDelete(null)}
            />
        </>
    );
};

export default UpdateJobs;
