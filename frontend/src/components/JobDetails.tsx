import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import {
    FiMapPin,
    FiBriefcase,
    FiClock,
    FiShare2,
    FiArrowLeft,
    FiX,
} from "react-icons/fi";
import Navbar from "./Navbar";
import { API } from "../config/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/useToast";
import Button from "./Button";
import SaveJobButton from "./SaveJobButton";
import { formatDate, formatSalary, isJobOpen, type Job } from "../constants/job";

const splitLines = (text?: string) =>
    (text || "")
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);

const JobDetails = () => {
    const { jobId } = useParams<{ jobId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
    const detailsRef = useRef<HTMLElement>(null);
    const { user, loadingUser } = useAuth();
    const toast = useToast();

    const initialStateJob = (() => {
        const fromState = (location.state as { job?: Job } | null)?.job;
        return fromState && fromState._id === jobId ? fromState : null;
    })();

    const [job, setJob] = useState<Job | null>(initialStateJob);
    const [loading, setLoading] = useState(!initialStateJob);
    const [notFound, setNotFound] = useState(false);
    const [shareHint, setShareHint] = useState<string | null>(null);
    const [alreadyApplied, setAlreadyApplied] = useState(false);
    const [checkingApplied, setCheckingApplied] = useState(false);
    const [showApplyModal, setShowApplyModal] = useState(false);
    const [coverLetter, setCoverLetter] = useState("");
    const [applying, setApplying] = useState(false);

    useEffect(() => {
        if (!jobId) {
            setNotFound(true);
            setLoading(false);
            return;
        }

        const fromState = (location.state as { job?: Job } | null)?.job;
        const stateJob =
            fromState && fromState._id === jobId ? fromState : null;

        // Instant paint from list navigation when ids match
        if (stateJob) {
            setJob(stateJob);
            setLoading(false);
            setNotFound(false);
        } else {
            setLoading(true);
        }

        let cancelled = false;
        const hadState = Boolean(stateJob);

        const load = async () => {
            try {
                const res = await axios.get(`${API.getJobById}/${jobId}`);
                if (cancelled) return;
                const serverJob = res.data?.job as Job | undefined;
                if (!serverJob) {
                    setNotFound(true);
                    setJob(null);
                    return;
                }
                setJob(serverJob);
                setNotFound(false);
            } catch (err) {
                if (cancelled) return;
                const status = axios.isAxiosError(err)
                    ? err.response?.status
                    : undefined;
                if (status === 404 || !hadState) {
                    setJob(null);
                    setNotFound(true);
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        void load();
        return () => {
            cancelled = true;
        };
    }, [jobId, location.state]);

    useEffect(() => {
        // Only job seekers have applications to check
        if (loadingUser || !user || user.role !== "jobseeker" || !jobId) {
            setAlreadyApplied(false);
            setCheckingApplied(false);
            return;
        }

        let cancelled = false;
        setCheckingApplied(true);

        const check = async () => {
            try {
                const res = await axios.get(API.myApplications, {
                    withCredentials: true,
                });
                if (cancelled) return;
                const apps = (res.data?.applications || []) as Array<{
                    job?: string | { _id?: string };
                }>;
                const applied = apps.some((app) => {
                    const id =
                        typeof app.job === "string"
                            ? app.job
                            : app.job?._id;
                    return id === jobId;
                });
                setAlreadyApplied(applied);
            } catch {
                if (!cancelled) setAlreadyApplied(false);
            } finally {
                if (!cancelled) setCheckingApplied(false);
            }
        };

        void check();
        return () => {
            cancelled = true;
        };
    }, [user, loadingUser, jobId]);

    const openApply = () => {
        if (!user) {
            const next = encodeURIComponent(location.pathname);
            navigate(`/login?next=${next}`);
            return;
        }
        if (alreadyApplied) {
            toast.info("You have already applied to this job");
            return;
        }
        setCoverLetter("");
        setShowApplyModal(true);
    };

    const submitApplication = async () => {
        if (!jobId || !user || applying) return;

        setApplying(true);
        try {
            await axios.post(
                `${API.applyToJob}/${jobId}`,
                { coverLetter: coverLetter.trim() || undefined },
                { withCredentials: true }
            );
            setAlreadyApplied(true);
            setShowApplyModal(false);
            setCoverLetter("");
            toast.success("Application submitted");
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const status = err.response?.status;
                const message =
                    (err.response?.data as { message?: string } | undefined)
                        ?.message || "Could not submit application";
                if (status === 409) {
                    setAlreadyApplied(true);
                    setShowApplyModal(false);
                    toast.warning(message);
                } else if (status === 401) {
                    const next = encodeURIComponent(location.pathname);
                    navigate(`/login?next=${next}`);
                } else {
                    toast.error(message);
                }
            } else {
                toast.error("Could not submit application");
            }
        } finally {
            setApplying(false);
        }
    };

    const handleShare = async () => {
        const url = window.location.href;
        try {
            if (navigator.share) {
                await navigator.share({ title: job?.jobTitle, url });
                return;
            }
            await navigator.clipboard.writeText(url);
            setShareHint("Link copied");
            window.setTimeout(() => setShareHint(null), 2000);
        } catch {
            setShareHint("Could not share");
            window.setTimeout(() => setShareHint(null), 2000);
        }
    };

    if (loading && !job) {
        return (
            <>
                <Navbar />
                <div className="min-h-screen bg-bg pt-24">
                    <div className="mx-auto max-w-3xl px-4 sm:px-6">
                        <div className="animate-pulse space-y-4">
                            <div className="h-4 w-28 rounded bg-border" />
                            <div className="h-10 w-3/4 rounded bg-border" />
                            <div className="h-5 w-1/2 rounded bg-border" />
                            <div className="h-5 w-2/3 rounded bg-border" />
                            <div className="mt-8 flex gap-3">
                                <div className="h-11 w-36 rounded-lg bg-border" />
                                <div className="h-11 w-28 rounded-lg bg-border" />
                            </div>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    if (notFound || !job) {
        return (
            <>
                <Navbar />
                <div className="flex min-h-screen items-center justify-center bg-bg px-4 pt-20">
                    <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
                        <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-2xl bg-accent-soft">
                            <FiBriefcase className="text-accent" size={24} />
                        </div>
                        <h1 className="font-display text-2xl font-semibold text-ink">
                            Job Not Found
                        </h1>
                        <p className="mt-2 text-sm text-muted">
                            This role doesn&apos;t exist or is no longer available.
                        </p>
                        <button
                            type="button"
                            onClick={() => navigate("/jobspage")}
                            className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover cursor-pointer"
                        >
                            <FiArrowLeft size={16} />
                            Back to jobs
                        </button>
                    </div>
                </div>
            </>
        );
    }

    const jobOpen = isJobOpen(job);
    const responsibilities = splitLines(job.jobResponsibilities);
    const requirements = splitLines(job.jobRequirements);

    return (
        <>
            <Navbar />
            <div className="min-h-screen bg-bg pt-20">
                {/* Hero / first viewport */}
                <section className="relative overflow-hidden border-b border-border">
                    <div
                        className="pointer-events-none absolute inset-0 opacity-90"
                        aria-hidden="true"
                        style={{
                            background:
                                "radial-gradient(ellipse 70% 60% at 90% 0%, rgba(14,124,123,0.12), transparent 55%), radial-gradient(ellipse 50% 40% at 0% 100%, rgba(231,244,243,0.85), transparent 50%)",
                        }}
                    />

                    <div className="relative mx-auto max-w-3xl px-4 pb-12 pt-8 sm:px-6 sm:pt-12">
                        <button
                            type="button"
                            onClick={() => navigate("/jobspage")}
                            className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-accent cursor-pointer"
                        >
                            <FiArrowLeft size={16} />
                            Back to jobs
                        </button>

                        <p className="text-sm font-medium text-accent">{job.companyName}</p>

                        <h1 className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl md:text-5xl">
                            {job.jobTitle}
                        </h1>

                        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted">
                            <span className="inline-flex items-center gap-1.5">
                                <FiMapPin size={14} className="text-accent" />
                                {job.jobLocation}
                            </span>
                            <span className="rounded-md border border-accent/20 bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">
                                {job.jobLocationType}
                            </span>
                            <span className="rounded-md border border-border bg-surface px-2 py-0.5 text-xs font-medium text-ink">
                                {job.jobType}
                            </span>
                            {job.jobCategory && (
                                <span className="inline-flex items-center gap-1.5">
                                    <FiBriefcase size={14} />
                                    {job.jobCategory}
                                </span>
                            )}
                            <span className="inline-flex items-center gap-1.5">
                                <FiClock size={14} />
                                Posted {formatDate(job.createdAt)}
                            </span>
                        </div>

                        {(job.minSalary > 0 || job.maxSalary > 0) && (
                            <p className="mt-4 text-lg font-semibold text-success">
                                {formatSalary(
                                    job.minSalary,
                                    job.maxSalary,
                                    job.salaryCurrency || "",
                                    job.salaryType
                                )}
                            </p>
                        )}

                        {/* One CTA group */}
                        <div className="mt-8 flex flex-wrap items-center gap-3">
                            {user?.role === "employer" ? (
                                <p className="rounded-lg border border-border bg-surface px-4 py-3 text-sm text-muted">
                                    Signed in as an employer — switch to a job seeker account to apply.
                                </p>
                            ) : alreadyApplied ? (
                                <button
                                    type="button"
                                    disabled
                                    className="rounded-lg border border-accent/30 bg-accent-soft px-6 py-3 text-sm font-semibold text-accent cursor-default"
                                >
                                    Applied
                                </button>
                            ) : !jobOpen ? (
                                <p className="rounded-lg border border-warning/30 bg-warning/10 px-4 py-3 text-sm font-medium text-warning">
                                    {job.status === "closed"
                                        ? "This job is closed and no longer accepting applications."
                                        : "This job has expired and is no longer accepting applications."}
                                </p>
                            ) : (
                                <button
                                    type="button"
                                    onClick={openApply}
                                    disabled={checkingApplied}
                                    className="rounded-lg bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover cursor-pointer disabled:cursor-wait disabled:opacity-70"
                                >
                                    Apply
                                </button>
                            )}
                            <SaveJobButton jobId={job._id} variant="button" />
                            <button
                                type="button"
                                onClick={() =>
                                    detailsRef.current?.scrollIntoView({
                                        behavior: "smooth",
                                        block: "start",
                                    })
                                }
                                className="rounded-lg border border-border bg-surface px-6 py-3 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent cursor-pointer"
                            >
                                View details
                            </button>
                            <button
                                type="button"
                                onClick={handleShare}
                                className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-3 text-sm font-medium text-muted transition-colors hover:border-accent hover:text-accent cursor-pointer"
                            >
                                <FiShare2 size={16} />
                                Share
                            </button>
                            {shareHint && (
                                <span className="text-xs font-medium text-accent">
                                    {shareHint}
                                </span>
                            )}
                        </div>

                        {loading && (
                            <p className="mt-4 text-xs text-muted">Refreshing from server…</p>
                        )}
                    </div>
                </section>

                {/* Details below fold — single column, not a card dashboard */}
                <section
                    ref={detailsRef}
                    className="mx-auto max-w-3xl space-y-10 px-4 py-12 sm:px-6"
                >
                    <div>
                        <h2 className="font-display text-xl font-semibold text-ink">
                            About This Role
                        </h2>
                        <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-muted sm:text-base">
                            {job.jobDescription || "No description provided."}
                        </p>
                    </div>

                    {responsibilities.length > 0 && (
                        <div>
                            <h2 className="font-display text-xl font-semibold text-ink">
                                Responsibilities
                            </h2>
                            <ul className="mt-4 space-y-2.5">
                                {responsibilities.map((item) => (
                                    <li
                                        key={item}
                                        className="flex gap-3 text-sm leading-relaxed text-muted sm:text-base"
                                    >
                                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {requirements.length > 0 && (
                        <div>
                            <h2 className="font-display text-xl font-semibold text-ink">
                                Requirements
                            </h2>
                            <ul className="mt-4 space-y-2.5">
                                {requirements.map((item) => (
                                    <li
                                        key={item}
                                        className="flex gap-3 text-sm leading-relaxed text-muted sm:text-base"
                                    >
                                        <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                                        <span>{item}</span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    {job.jobSkills?.length > 0 && (
                        <div>
                            <h2 className="font-display text-xl font-semibold text-ink">
                                Skills
                            </h2>
                            <div className="mt-4 flex flex-wrap gap-2">
                                {job.jobSkills.map((skill) => (
                                    <span
                                        key={skill}
                                        className="rounded-md border border-border bg-surface px-3 py-1.5 text-xs font-medium text-ink"
                                    >
                                        {skill}
                                    </span>
                                ))}
                            </div>
                        </div>
                    )}

                    <div className="border-t border-border pt-6 text-sm text-muted">
                        <p>
                            {job.companyName}
                            {job.companyLocation ? ` · ${job.companyLocation}` : ""}
                        </p>
                        {job.expireAt && (
                            <p className="mt-1">Expires {formatDate(job.expireAt)}</p>
                        )}
                    </div>
                </section>
            </div>

            {showApplyModal && (
                <div className="fixed inset-0 z-[60] flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
                    <div
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="apply-title"
                        className="w-full max-w-md border border-border/70 bg-surface p-5 shadow-xl sm:p-6"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div>
                                <h2
                                    id="apply-title"
                                    className="font-display text-lg font-semibold text-ink"
                                >
                                    Apply to this role
                                </h2>
                                <p className="mt-1 text-xs text-muted">
                                    {job.jobTitle} · {job.companyName}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowApplyModal(false)}
                                className="p-1 text-muted transition-colors hover:text-ink cursor-pointer"
                                aria-label="Close"
                            >
                                <FiX size={18} />
                            </button>
                        </div>

                        <label className="mt-5 block text-[0.6875rem] font-medium tracking-wide text-muted">
                            Cover letter{" "}
                            <span className="font-normal text-muted/70">(optional)</span>
                        </label>
                        <textarea
                            value={coverLetter}
                            onChange={(e) => setCoverLetter(e.target.value)}
                            rows={5}
                            maxLength={2000}
                            placeholder="A short note about why you’re a fit…"
                            className="mt-1.5 w-full resize-y border-0 border-b border-border/70 bg-transparent py-2.5 text-xs text-ink outline-none placeholder:text-muted/50 focus:border-accent sm:text-[0.8125rem]"
                        />
                        <p className="mt-1 text-[0.625rem] text-muted">
                            {coverLetter.length}/2000
                        </p>

                        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                            <Button
                                type="button"
                                variant="secondary"
                                size="md"
                                onClick={() => setShowApplyModal(false)}
                                disabled={applying}
                            >
                                Cancel
                            </Button>
                            <Button
                                type="button"
                                variant="primary"
                                size="md"
                                loading={applying}
                                loadingText="Submitting…"
                                onClick={submitApplication}
                            >
                                Submit application
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default JobDetails;
