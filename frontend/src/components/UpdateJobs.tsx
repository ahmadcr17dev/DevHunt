import { useCallback, useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { FiBriefcase, FiEdit2, FiTrash2, FiMapPin, FiPlus, FiSearch, FiUsers } from "react-icons/fi";
import { API } from "../config/api";
import { useToast } from "../context/useToast";
import ConfirmDialog from "./ConfirmDialog";
import { formatDate, type Job } from "../constants/job";

const isExpired = (job: Job) => new Date(job.expireAt).getTime() < Date.now();

const UpdateJobs = () => {
    const navigate = useNavigate();
    const toast = useToast();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [search, setSearch] = useState("");
    const [jobToDelete, setJobToDelete] = useState<Job | null>(null);
    const [deleting, setDeleting] = useState(false);
    const [togglingId, setTogglingId] = useState<string | null>(null);

    const fetchJobs = useCallback(
        () =>
            axios
                .get(API.getMyJobs, { withCredentials: true })
                .then((res) => setJobs(res.data.jobs || []))
                .catch(() => setError("Failed to load jobs. Please try again."))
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
            toast.error("Failed to delete job");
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
            toast.success(next === "active" ? "Job reopened" : "Job closed — pending applicants were notified");
        } catch {
            setJobs((prev) => prev.map((j) => (j._id === job._id ? { ...j, status: previous } : j)));
            toast.error("Could not update job status");
        } finally {
            setTogglingId(null);
        }
    };

    const q = search.trim().toLowerCase();
    const filteredJobs = jobs.filter(
        (j) => !q || j.jobTitle.toLowerCase().includes(q) || j.companyName.toLowerCase().includes(q)
    );

    return (
        <div className="min-h-screen bg-bg">
            <div className="border-b border-border bg-surface">
                <div className="mx-auto flex max-w-5xl flex-wrap items-end justify-between gap-4 px-4 py-8 sm:px-6 sm:py-10">
                    <div>
                        <p className="text-sm font-medium text-accent">Employer</p>
                        <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                            Manage Jobs
                        </h1>
                        <p className="mt-2 text-sm text-muted">
                            {jobs.length} job{jobs.length !== 1 ? "s" : ""} posted
                        </p>
                    </div>
                    <button
                        type="button"
                        onClick={() => navigate("/employer/createjob")}
                        className="inline-flex items-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover cursor-pointer"
                    >
                        <FiPlus size={16} />
                        Post a job
                    </button>
                </div>
            </div>

            <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
                <div className="relative mb-6">
                    <FiSearch size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
                    <input
                        type="search"
                        placeholder="Search by job title or company…"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        className="w-full rounded-lg border border-border bg-surface py-2.5 pl-10 pr-4 text-sm text-ink outline-none placeholder:text-muted/70 focus:border-accent"
                    />
                </div>

                {error && (
                    <p className="mb-4 rounded-xl border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
                        {error}
                    </p>
                )}

                {loading ? (
                    <div className="animate-pulse space-y-2">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="h-16 rounded-xl bg-border/70" />
                        ))}
                    </div>
                ) : filteredJobs.length === 0 ? (
                    <div className="rounded-2xl border border-border bg-surface py-16 text-center">
                        <FiBriefcase size={32} className="mx-auto mb-3 text-muted" />
                        <p className="font-medium text-ink">No jobs found</p>
                        <p className="mt-1 text-sm text-muted">
                            {search ? "Try a different search term." : "You haven't posted any jobs yet."}
                        </p>
                    </div>
                ) : (
                    <div className="overflow-hidden rounded-2xl border border-border bg-surface">
                        <div className="hidden grid-cols-12 border-b border-border bg-bg px-5 py-3 text-xs font-semibold uppercase tracking-wider text-muted md:grid">
                            <span className="col-span-5">Job</span>
                            <span className="col-span-3">Type</span>
                            <span className="col-span-2">Status</span>
                            <span className="col-span-2 text-right">Actions</span>
                        </div>

                        <ul className="divide-y divide-border">
                            {filteredJobs.map((job) => {
                                const expired = isExpired(job);
                                const active = job.status === "active";
                                return (
                                    <li
                                        key={job._id}
                                        className="grid grid-cols-1 items-center gap-3 px-5 py-4 transition-colors hover:bg-bg md:grid-cols-12 md:gap-0"
                                    >
                                        <div className="min-w-0 md:col-span-5 md:pr-3">
                                            <p className="truncate text-sm font-semibold text-ink">{job.jobTitle}</p>
                                            <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-muted">
                                                {job.companyName}
                                                <span>·</span>
                                                <FiMapPin size={10} className="shrink-0" />
                                                {job.jobLocation}
                                            </p>
                                            <p className="mt-0.5 text-xs text-muted">
                                                Posted {formatDate(job.createdAt)} · Expires {formatDate(job.expireAt)}
                                            </p>
                                        </div>

                                        <div className="flex flex-wrap gap-1.5 md:col-span-3">
                                            <span className="rounded-md border border-border bg-bg px-2 py-0.5 text-xs font-medium text-muted">
                                                {job.jobType}
                                            </span>
                                            <span className="rounded-md border border-accent/20 bg-accent-soft px-2 py-0.5 text-xs font-medium text-accent">
                                                {job.jobLocationType}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-2 md:col-span-2">
                                            <button
                                                type="button"
                                                role="switch"
                                                aria-checked={active}
                                                onClick={() => handleToggleStatus(job)}
                                                disabled={togglingId === job._id}
                                                title={active ? "Close job" : "Reopen job"}
                                                className={`relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors cursor-pointer disabled:opacity-60 ${
                                                    active ? "bg-accent" : "bg-border"
                                                }`}
                                            >
                                                <span
                                                    className={`inline-block size-4 rounded-full bg-white shadow transition-transform ${
                                                        active ? "translate-x-4.5" : "translate-x-0.5"
                                                    }`}
                                                />
                                            </button>
                                            <span className="text-xs font-medium text-ink">
                                                {active ? (expired ? "Expired" : "Open") : "Closed"}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-1 md:col-span-2 md:justify-end">
                                            <button
                                                type="button"
                                                onClick={() => navigate(`/employer/jobs/${job._id}/applicants`)}
                                                className="rounded-lg p-2 text-muted transition-colors hover:bg-accent-soft hover:text-accent cursor-pointer"
                                                title="View applicants"
                                                aria-label={`View applicants for ${job.jobTitle}`}
                                            >
                                                <FiUsers size={15} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => navigate(`/employer/updatejob/${job._id}`)}
                                                className="rounded-lg p-2 text-muted transition-colors hover:bg-bg hover:text-ink cursor-pointer"
                                                title="Edit job"
                                                aria-label={`Edit ${job.jobTitle}`}
                                            >
                                                <FiEdit2 size={15} />
                                            </button>
                                            <button
                                                type="button"
                                                onClick={() => setJobToDelete(job)}
                                                className="rounded-lg p-2 text-muted transition-colors hover:bg-warning/10 hover:text-warning cursor-pointer"
                                                title="Delete job"
                                                aria-label={`Delete ${job.jobTitle}`}
                                            >
                                                <FiTrash2 size={15} />
                                            </button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>

                        <div className="border-t border-border bg-bg px-5 py-3">
                            <p className="text-xs text-muted">
                                Showing {filteredJobs.length} of {jobs.length} jobs
                            </p>
                        </div>
                    </div>
                )}
            </div>

            <ConfirmDialog
                open={!!jobToDelete}
                title="Delete this job?"
                message={
                    <>
                        <span className="font-medium text-ink">{jobToDelete?.jobTitle}</span> and all of its
                        applications will be permanently removed.
                    </>
                }
                confirmLabel="Delete"
                busy={deleting}
                onConfirm={handleDelete}
                onCancel={() => setJobToDelete(null)}
            />
        </div>
    );
};

export default UpdateJobs;
