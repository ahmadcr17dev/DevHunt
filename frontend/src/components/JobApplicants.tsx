import { useEffect, useState } from "react";
import axios from "axios";
import { NavLink, useParams } from "react-router-dom";
import { FiAlertCircle, FiChevronDown, FiGlobe, FiLinkedin, FiMail, FiMapPin, FiPhone, FiUsers } from "react-icons/fi";
import { API } from "../config/api";
import { useToast } from "../context/useToast";
import { safeUrl } from "../utils/url";
import { initialsOf, timeAgo } from "../utils/format";
import PageHeader from "./ui/PageHeader";
import EmptyState from "./ui/EmptyState";
import StatusBadge from "./ui/StatusBadge";
import { APPLICATION_STATUSES, APPLICATION_STATUS_META, type ApplicationStatus } from "../constants/status";

type Applicant = {
    _id: string;
    username?: string;
    fullname?: string;
    email?: string;
    phone?: string;
    location?: string;
    jobTitle?: string;
    domain?: string;
    skills?: string;
    bio?: string;
    experienceYears?: string;
    education?: string;
    availability?: string;
    workPreference?: string;
    linkedinUrl?: string;
    portfolioUrl?: string;
};

type Application = {
    _id: string;
    status: ApplicationStatus;
    createdAt: string;
    coverLetter?: string;
    applicant: Applicant | null;
};

type JobInfo = {
    _id: string;
    jobTitle: string;
    companyName: string;
};

const JobApplicants = () => {
    const { id } = useParams<{ id: string }>();
    const toast = useToast();

    const [job, setJob] = useState<JobInfo | null>(null);
    const [applications, setApplications] = useState<Application[]>([]);
    const [loading, setLoading] = useState(true);
    const [updatingId, setUpdatingId] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [expandedId, setExpandedId] = useState<string | null>(null);
    const [statusFilter, setStatusFilter] = useState<ApplicationStatus | "all">("all");

    const countFor = (st: ApplicationStatus | "all") =>
        st === "all" ? applications.length : applications.filter((a) => a.status === st).length;
    const visible = statusFilter === "all" ? applications : applications.filter((a) => a.status === statusFilter);

    useEffect(() => {
        if (!id) {
            setError("This job doesn't exist.");
            setLoading(false);
            return;
        }

        let cancelled = false;

        const load = async () => {
            try {
                const res = await axios.get(`${API.jobApplicants}/${id}`, { withCredentials: true });
                if (cancelled) return;
                setJob(res.data?.job || null);
                setApplications(res.data?.applications || []);
            } catch (err) {
                if (cancelled) return;
                setError(
                    (axios.isAxiosError(err) &&
                        (err.response?.data as { message?: string } | undefined)?.message) ||
                        "Check your connection and reload the page."
                );
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        void load();
        return () => {
            cancelled = true;
        };
    }, [id]);

    const updateStatus = async (applicationId: string, status: ApplicationStatus) => {
        setUpdatingId(applicationId);
        const previous = applications.find((a) => a._id === applicationId)?.status;

        setApplications((prev) => prev.map((a) => (a._id === applicationId ? { ...a, status } : a)));

        try {
            await axios.patch(
                `${API.updateApplicationStatus}/${applicationId}/status`,
                { status },
                { withCredentials: true }
            );
            toast.success(`Marked as ${APPLICATION_STATUS_META[status].label.toLowerCase()}. The applicant was notified.`);
        } catch {
            if (previous) {
                setApplications((prev) => prev.map((a) => (a._id === applicationId ? { ...a, status: previous } : a)));
            }
            toast.error("Could not update the status");
        } finally {
            setUpdatingId(null);
        }
    };

    return (
        <>
            <PageHeader
                width="4xl"
                back={{ to: "/employer/updatejobs", label: "Manage jobs" }}
                eyebrow="Applicants"
                title={job?.jobTitle || (loading ? "Loading…" : "Job applicants")}
                description={
                    loading
                        ? undefined
                        : `${job?.companyName ? `${job.companyName} · ` : ""}${applications.length} ${
                              applications.length === 1 ? "application" : "applications"
                          }`
                }
            />

            <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
                {loading ? (
                    <div className="space-y-3" aria-hidden="true">
                        {[0, 1].map((i) => (
                            <div key={i} className="h-28 animate-pulse rounded-2xl border border-border bg-surface" />
                        ))}
                    </div>
                ) : error ? (
                    <EmptyState
                        tone="error"
                        icon={FiAlertCircle}
                        title="We couldn't load the applicants"
                        description={error}
                        action={
                            <NavLink
                                to="/employer/updatejobs"
                                className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink hover:bg-bg"
                            >
                                Back to jobs
                            </NavLink>
                        }
                    />
                ) : applications.length === 0 ? (
                    <EmptyState
                        icon={FiUsers}
                        title="No applicants yet"
                        description="When developers apply to this job, their profiles appear here. You'll also get a notification."
                    />
                ) : (
                    <>
                        <div
                            role="group"
                            aria-label="Filter by status"
                            className="mb-5 flex flex-wrap gap-1 rounded-xl bg-surface p-1 ring-1 ring-border sm:w-fit"
                        >
                            {(["all", ...APPLICATION_STATUSES] as const).map((st) => (
                                <button
                                    key={st}
                                    type="button"
                                    onClick={() => setStatusFilter(st)}
                                    aria-pressed={statusFilter === st}
                                    className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors cursor-pointer ${
                                        statusFilter === st ? "bg-ink text-white" : "text-muted hover:bg-bg hover:text-ink"
                                    }`}
                                >
                                    {st === "all" ? "All" : APPLICATION_STATUS_META[st].label}
                                    <span className="ml-1.5 tabular-nums opacity-70">{countFor(st)}</span>
                                </button>
                            ))}
                        </div>

                        {visible.length === 0 ? (
                            <p className="rounded-2xl border border-dashed border-border bg-surface px-4 py-10 text-center text-sm text-muted">
                                No applications are marked{" "}
                                {statusFilter !== "all" && APPLICATION_STATUS_META[statusFilter].label.toLowerCase()}.
                            </p>
                        ) : (
                            <ul className="space-y-3">
                                {visible.map((app) => (
                                    <ApplicantRow
                                        key={app._id}
                                        app={app}
                                        expanded={expandedId === app._id}
                                        onToggle={() => setExpandedId(expandedId === app._id ? null : app._id)}
                                        updating={updatingId === app._id}
                                        onStatus={(s) => updateStatus(app._id, s)}
                                    />
                                ))}
                            </ul>
                        )}
                    </>
                )}
            </div>
        </>
    );
};

const ApplicantRow = ({
    app,
    expanded,
    onToggle,
    updating,
    onStatus,
}: {
    app: Application;
    expanded: boolean;
    onToggle: () => void;
    updating: boolean;
    onStatus: (s: ApplicationStatus) => void;
}) => {
    const person = app.applicant;
    const name = person?.fullname || person?.username || "Applicant";
    const meta = APPLICATION_STATUS_META[app.status] ?? APPLICATION_STATUS_META.pending;
    const linkedin = safeUrl(person?.linkedinUrl);
    const portfolio = safeUrl(person?.portfolioUrl);
    const skills = (person?.skills || "")
        .split(",")
        .map((x) => x.trim())
        .filter(Boolean);
    const detailsId = `applicant-${app._id}`;
    const selectId = `status-${app._id}`;

    const facts = [
        ["Domain", person?.domain],
        ["Experience", person?.experienceYears],
        ["Education", person?.education],
        ["Availability", person?.availability],
        ["Work preference", person?.workPreference],
    ].filter(([, v]) => v) as [string, string][];

    return (
        <li className="rounded-2xl border border-border bg-surface shadow-card">
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:p-6">
                <span
                    className="flex size-11 shrink-0 items-center justify-center rounded-full bg-accent-soft font-display text-sm font-semibold text-accent"
                    aria-hidden="true"
                >
                    {initialsOf(name)}
                </span>

                <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <h2 className="font-display text-base font-semibold text-ink sm:text-lg">{name}</h2>
                        <StatusBadge label={meta.label} badge={meta.badge} dot={meta.dot} />
                    </div>
                    <p className="mt-0.5 text-sm text-muted">
                        {person?.jobTitle || (person?.username ? `@${person.username}` : "Profile unavailable")}
                        {person?.location ? ` · ${person.location}` : ""}
                    </p>
                    <p className="mt-1 text-xs text-muted">Applied {timeAgo(app.createdAt)}</p>

                    {app.coverLetter && !expanded && (
                        <p className="mt-3 line-clamp-2 rounded-xl bg-bg px-3.5 py-2.5 text-sm leading-relaxed text-ink/80">
                            {app.coverLetter}
                        </p>
                    )}

                    {person && (
                        <button
                            type="button"
                            onClick={onToggle}
                            aria-expanded={expanded}
                            aria-controls={detailsId}
                            className="mt-3 inline-flex items-center gap-1 rounded-md text-sm font-semibold text-accent hover:text-accent-hover cursor-pointer"
                        >
                            {expanded ? "Hide profile" : "View full profile"}
                            <FiChevronDown
                                size={15}
                                className={`transition-transform ${expanded ? "rotate-180" : ""}`}
                                aria-hidden="true"
                            />
                        </button>
                    )}
                </div>

                <div className="shrink-0 sm:w-44">
                    <label htmlFor={selectId} className="mb-1 block text-xs font-medium text-muted">
                        Status
                    </label>
                    <select
                        id={selectId}
                        value={app.status}
                        disabled={updating}
                        onChange={(e) => onStatus(e.target.value as ApplicationStatus)}
                        className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-medium text-ink outline-none transition-colors hover:border-ink/20 focus:border-accent disabled:opacity-60"
                    >
                        {APPLICATION_STATUSES.map((s) => (
                            <option key={s} value={s}>
                                {APPLICATION_STATUS_META[s].label}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {expanded && person && (
                <div id={detailsId} className="grid gap-6 border-t border-border bg-bg/50 p-5 text-sm sm:grid-cols-2 sm:p-6">
                    <div>
                        <h3 className="text-xs font-semibold text-muted">Contact</h3>
                        <div className="mt-2 space-y-2 text-ink">
                            {person.email && (
                                <a href={`mailto:${person.email}`} className="flex items-center gap-2 break-all hover:text-accent">
                                    <FiMail size={14} className="shrink-0 text-muted" aria-hidden="true" /> {person.email}
                                </a>
                            )}
                            {person.phone && (
                                <a href={`tel:${person.phone}`} className="flex items-center gap-2 hover:text-accent">
                                    <FiPhone size={14} className="shrink-0 text-muted" aria-hidden="true" /> {person.phone}
                                </a>
                            )}
                            {person.location && (
                                <p className="flex items-center gap-2">
                                    <FiMapPin size={14} className="shrink-0 text-muted" aria-hidden="true" /> {person.location}
                                </p>
                            )}
                            {linkedin && (
                                <a href={linkedin} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-accent">
                                    <FiLinkedin size={14} className="shrink-0 text-muted" aria-hidden="true" /> LinkedIn
                                    <span className="sr-only">(opens in a new tab)</span>
                                </a>
                            )}
                            {portfolio && (
                                <a href={portfolio} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 hover:text-accent">
                                    <FiGlobe size={14} className="shrink-0 text-muted" aria-hidden="true" /> Portfolio
                                    <span className="sr-only">(opens in a new tab)</span>
                                </a>
                            )}
                        </div>
                    </div>

                    {facts.length > 0 && (
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                            {facts.map(([k, v]) => (
                                <div key={k}>
                                    <dt className="text-xs text-muted">{k}</dt>
                                    <dd className="mt-0.5 font-medium text-ink">{v}</dd>
                                </div>
                            ))}
                        </dl>
                    )}

                    {skills.length > 0 && (
                        <div className="sm:col-span-2">
                            <h3 className="text-xs font-semibold text-muted">Skills</h3>
                            <ul className="mt-2 flex flex-wrap gap-1.5">
                                {skills.map((sk) => (
                                    <li key={sk} className="rounded-md border border-border bg-surface px-2 py-1 text-xs font-medium text-ink">
                                        {sk}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {person.bio && (
                        <div className="sm:col-span-2">
                            <h3 className="text-xs font-semibold text-muted">About</h3>
                            <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-ink/80">{person.bio}</p>
                        </div>
                    )}

                    {app.coverLetter && (
                        <div className="sm:col-span-2">
                            <h3 className="text-xs font-semibold text-muted">Cover letter</h3>
                            <p className="mt-1.5 whitespace-pre-wrap leading-relaxed text-ink/80">{app.coverLetter}</p>
                        </div>
                    )}
                </div>
            )}
        </li>
    );
};

export default JobApplicants;
