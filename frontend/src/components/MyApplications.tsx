import { useEffect, useState } from "react";
import axios from "axios";
import { NavLink } from "react-router-dom";
import { FiAlertCircle, FiArrowRight, FiClock, FiSend } from "react-icons/fi";
import Navbar from "./Navbar";
import Footer from "./Footer";
import ConfirmDialog from "./ConfirmDialog";
import PageHeader from "./ui/PageHeader";
import EmptyState from "./ui/EmptyState";
import StatusBadge from "./ui/StatusBadge";
import { API } from "../config/api";
import { useToast } from "../context/useToast";
import { APPLICATION_STATUSES, APPLICATION_STATUS_META, type ApplicationStatus } from "../constants/status";
import { categoryIcon } from "../constants/categoryIcons";
import { timeAgo } from "../utils/format";

type ApplicationJob = {
    _id: string;
    jobTitle?: string;
    companyName?: string;
    companyLocation?: string;
    jobCategory?: string;
    status?: string;
};

type Application = {
    _id: string;
    status: ApplicationStatus;
    createdAt: string;
    job: ApplicationJob | string | null;
};

const jobOf = (app: Application) => (app.job && typeof app.job === "object" ? app.job : null);
const jobIdOf = (app: Application) => (typeof app.job === "string" ? app.job : app.job?._id || null);

const MyApplications = () => {
    const toast = useToast();
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [withdrawTarget, setWithdrawTarget] = useState<Application | null>(null);
    const [withdrawing, setWithdrawing] = useState(false);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const res = await axios.get(API.myApplications, { withCredentials: true });
                if (!cancelled) setApplications(res.data?.applications || []);
            } catch {
                if (!cancelled) setError(true);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        void load();
        return () => {
            cancelled = true;
        };
    }, []);

    const confirmWithdraw = async () => {
        if (!withdrawTarget) return;
        setWithdrawing(true);
        try {
            await axios.delete(`${API.updateApplicationStatus}/${withdrawTarget._id}`, { withCredentials: true });
            setApplications((prev) => prev.filter((a) => a._id !== withdrawTarget._id));
            toast.success("Application withdrawn");
            setWithdrawTarget(null);
        } catch (err) {
            toast.error(
                axios.isAxiosError(err) && err.response?.data?.message
                    ? err.response.data.message
                    : "Could not withdraw application"
            );
        } finally {
            setWithdrawing(false);
        }
    };

    const counts = APPLICATION_STATUSES.map((status) => ({
        status,
        count: applications.filter((a) => a.status === status).length,
    }));

    return (
        <div className="flex min-h-dvh flex-col bg-bg">
            <Navbar />
            <PageHeader
                underNavbar
                width="4xl"
                eyebrow="Job search"
                title="My applications"
                description={
                    loading
                        ? "Loading your applications…"
                        : applications.length > 0
                          ? "Track every role you've applied to. Employers update the status as they review."
                          : "Roles you apply to appear here with their status."
                }
            >
                {!loading && applications.length > 0 && (
                    <dl className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
                        {counts.map(({ status, count }) => {
                            const meta = APPLICATION_STATUS_META[status];
                            return (
                                <div key={status} className="rounded-xl border border-border bg-surface px-4 py-3">
                                    <dt className="flex items-center gap-1.5 text-xs font-medium text-muted">
                                        <span className={`size-1.5 rounded-full ${meta.dot}`} aria-hidden="true" />
                                        {meta.seekerLabel}
                                    </dt>
                                    <dd className="mt-1 font-display text-2xl font-semibold text-ink">{count}</dd>
                                </div>
                            );
                        })}
                    </dl>
                )}
            </PageHeader>

            <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
                {loading ? (
                    <div className="space-y-3" aria-hidden="true">
                        {[0, 1, 2].map((i) => (
                            <div key={i} className="h-24 animate-pulse rounded-2xl border border-border bg-surface" />
                        ))}
                    </div>
                ) : error ? (
                    <EmptyState
                        tone="error"
                        icon={FiAlertCircle}
                        title="We couldn't load your applications"
                        description="Check your connection and reload the page."
                    />
                ) : applications.length === 0 ? (
                    <EmptyState
                        icon={FiSend}
                        title="No applications yet"
                        description="Find a role that fits and apply in a minute. You'll follow its progress here."
                        action={
                            <NavLink
                                to="/jobspage"
                                className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
                            >
                                Browse jobs
                                <FiArrowRight size={16} aria-hidden="true" />
                            </NavLink>
                        }
                    />
                ) : (
                    <ul className="space-y-3">
                        {applications.map((app) => {
                            const job = jobOf(app);
                            const id = jobIdOf(app);
                            const meta = APPLICATION_STATUS_META[app.status] ?? APPLICATION_STATUS_META.pending;
                            const Icon = categoryIcon(job?.jobCategory);

                            return (
                                <li
                                    key={app._id}
                                    className="group relative flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-card transition-all hover:border-accent/40 hover:shadow-raised sm:flex-row sm:items-center sm:p-6"
                                >
                                    <span className="hidden size-11 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent sm:flex">
                                        <Icon size={19} aria-hidden="true" />
                                    </span>
                                    <div className="min-w-0 flex-1">
                                        <h2 className="truncate font-display text-base font-semibold text-ink sm:text-lg">
                                            {id && job ? (
                                                <NavLink
                                                    to={`/jobdetail/${id}`}
                                                    className="stretched-link rounded-md transition-colors group-hover:text-accent"
                                                >
                                                    {job.jobTitle || "Untitled role"}
                                                </NavLink>
                                            ) : (
                                                <span className="text-muted">This job was removed</span>
                                            )}
                                        </h2>
                                        <p className="mt-0.5 truncate text-sm text-muted">
                                            {job?.companyName || "Company unavailable"}
                                        </p>
                                        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted">
                                            <FiClock size={12} aria-hidden="true" />
                                            Applied {timeAgo(app.createdAt)}
                                        </p>
                                    </div>
                                    <div className="relative z-10 flex shrink-0 items-center gap-3 sm:flex-col sm:items-end">
                                        <StatusBadge label={meta.seekerLabel} badge={meta.badge} dot={meta.dot} />
                                        {app.status === "pending" && (
                                            <button
                                                type="button"
                                                onClick={() => setWithdrawTarget(app)}
                                                className="rounded-md text-xs font-medium text-muted transition-colors hover:text-danger cursor-pointer"
                                            >
                                                Withdraw
                                            </button>
                                        )}
                                    </div>
                                </li>
                            );
                        })}
                    </ul>
                )}
            </main>

            <Footer />

            <ConfirmDialog
                open={!!withdrawTarget}
                tone="danger"
                title="Withdraw this application?"
                message={
                    <>
                        The employer will no longer see your application for{" "}
                        <span className="font-medium text-ink">
                            {(withdrawTarget && jobOf(withdrawTarget)?.jobTitle) || "this job"}
                        </span>
                        . You can apply again while the job is open.
                    </>
                }
                confirmLabel="Withdraw"
                busy={withdrawing}
                onConfirm={confirmWithdraw}
                onCancel={() => setWithdrawTarget(null)}
            />
        </div>
    );
};

export default MyApplications;
