import { useState, useEffect, type ReactNode } from "react";
import axios from "axios";
import { NavLink, useParams, useNavigate, useLocation } from "react-router-dom";
import {
    FiArrowLeft,
    FiBriefcase,
    FiCalendar,
    FiCheckCircle,
    FiClock,
    FiGlobe,
    FiLayers,
    FiMapPin,
    FiShare2,
} from "react-icons/fi";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { API } from "../config/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/useToast";
import Button from "./Button";
import SaveJobButton from "./SaveJobButton";
import Modal from "./ui/Modal";
import EmptyState from "./ui/EmptyState";
import { formatDate, formatSalary, isJobOpen, type Job } from "../constants/job";
import { categoryIcon } from "../constants/categoryIcons";
import { daysUntil, timeAgo } from "../utils/format";

const COVER_LETTER_MAX = 2000;

const splitLines = (text?: string) =>
    (text || "")
        .split("\n")
        .map((line) => line.replace(/^[-•*]\s*/, "").trim())
        .filter(Boolean);

const JobDetails = () => {
    const { jobId } = useParams<{ jobId: string }>();
    const navigate = useNavigate();
    const location = useLocation();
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
        const stateJob = fromState && fromState._id === jobId ? fromState : null;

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
                const status = axios.isAxiosError(err) ? err.response?.status : undefined;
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
                const res = await axios.get(API.myApplications, { withCredentials: true });
                if (cancelled) return;
                const apps = (res.data?.applications || []) as Array<{ job?: string | { _id?: string } }>;
                setAlreadyApplied(
                    apps.some((app) => (typeof app.job === "string" ? app.job : app.job?._id) === jobId)
                );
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
            navigate(`/login?next=${encodeURIComponent(location.pathname)}`);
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
            toast.success("Application sent. You can follow it in My applications.");
        } catch (err) {
            if (axios.isAxiosError(err)) {
                const status = err.response?.status;
                const message =
                    (err.response?.data as { message?: string } | undefined)?.message || "Could not submit application";
                if (status === 409) {
                    setAlreadyApplied(true);
                    setShowApplyModal(false);
                    toast.warning(message);
                } else if (status === 401) {
                    navigate(`/login?next=${encodeURIComponent(location.pathname)}`);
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

    const flashShareHint = (text: string) => {
        setShareHint(text);
        window.setTimeout(() => setShareHint(null), 2000);
    };

    const handleShare = async () => {
        const url = window.location.href;
        try {
            if (navigator.share) {
                await navigator.share({ title: job?.jobTitle, url });
                return;
            }
            await navigator.clipboard.writeText(url);
            flashShareHint("Link copied");
        } catch (err) {
            // Closing the native share sheet is not an error worth showing
            if (err instanceof DOMException && err.name === "AbortError") return;
            flashShareHint("Could not share");
        }
    };

    if (loading && !job) {
        return (
            <div className="min-h-dvh bg-bg">
                <Navbar />
                <div className="border-b border-border bg-surface pt-16">
                    <div className="mx-auto max-w-6xl animate-pulse space-y-4 px-4 py-10 sm:px-6 lg:px-8" aria-hidden="true">
                        <div className="h-4 w-24 rounded bg-border/70" />
                        <div className="size-14 rounded-2xl bg-border/70" />
                        <div className="h-9 w-2/3 rounded bg-border/70" />
                        <div className="h-4 w-1/3 rounded bg-border/70" />
                    </div>
                </div>
                <p className="sr-only" role="status">
                    Loading job
                </p>
            </div>
        );
    }

    if (notFound || !job) {
        return (
            <div className="flex min-h-dvh flex-col bg-bg">
                <Navbar />
                <main className="mx-auto flex w-full max-w-lg flex-1 items-center px-4 pb-16 pt-28">
                    <div className="w-full">
                        <EmptyState
                            icon={FiBriefcase}
                            title="Job not found"
                            description="This role was removed or the link is wrong. There are plenty of others to look at."
                            action={
                                <NavLink
                                    to="/jobspage"
                                    className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
                                >
                                    <FiArrowLeft size={16} aria-hidden="true" />
                                    Browse jobs
                                </NavLink>
                            }
                        />
                    </div>
                </main>
            </div>
        );
    }

    const jobOpen = isJobOpen(job);
    const responsibilities = splitLines(job.jobResponsibilities);
    const requirements = splitLines(job.jobRequirements);
    const hasSalary = job.minSalary > 0 || job.maxSalary > 0;
    const salary = hasSalary ? formatSalary(job.minSalary, job.maxSalary, job.salaryCurrency || "", job.salaryType) : null;
    const CategoryIcon = categoryIcon(job.jobCategory);
    const daysLeft = daysUntil(job.expireAt);
    const isEmployer = user?.role === "employer";
    // Only seekers and guests see apply controls; guests are sent to log in first
    const canApply = !isEmployer && jobOpen && !alreadyApplied;

    const applyControl = isEmployer ? (
        <p className="rounded-xl bg-bg px-4 py-3 text-sm text-muted">
            You&apos;re signed in as an employer. Use a job seeker account to apply.
        </p>
    ) : alreadyApplied ? (
        <div className="flex items-center gap-2.5 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-800">
            <FiCheckCircle size={17} aria-hidden="true" />
            <span>
                You applied.{" "}
                <NavLink to="/applications" className="underline underline-offset-2 hover:no-underline">
                    Track it
                </NavLink>
            </span>
        </div>
    ) : !jobOpen ? (
        <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm font-medium text-amber-800">
            {job.status === "closed"
                ? "The employer closed this job. It no longer accepts applications."
                : "This job has expired and no longer accepts applications."}
        </p>
    ) : (
        <Button
            type="button"
            variant="primary"
            size="lg"
            fullWidth
            onClick={openApply}
            loading={checkingApplied}
            loadingText="Checking…"
        >
            {user ? "Apply now" : "Log in to apply"}
        </Button>
    );

    return (
        <div className="flex min-h-dvh flex-col bg-bg">
            <Navbar />

            <header className="relative overflow-hidden border-b border-border bg-surface pt-16">
                <div className="page-wash pointer-events-none absolute inset-0" aria-hidden="true" />
                <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
                    <NavLink
                        to="/jobspage"
                        className="mb-6 inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted transition-colors hover:text-accent"
                    >
                        <FiArrowLeft size={15} aria-hidden="true" />
                        All jobs
                    </NavLink>

                    <div className="flex flex-col gap-5 sm:flex-row sm:items-start">
                        <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                            <CategoryIcon size={24} aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                            <p className="text-sm font-semibold text-accent">{job.companyName}</p>
                            <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                                {job.jobTitle}
                            </h1>
                            <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-muted">
                                <span className="inline-flex items-center gap-1.5">
                                    <FiMapPin size={14} aria-hidden="true" />
                                    {job.jobLocation}
                                </span>
                                <span className="inline-flex items-center gap-1.5">
                                    <FiClock size={14} aria-hidden="true" />
                                    Posted {timeAgo(job.createdAt)}
                                </span>
                                {loading && <span className="text-xs">Refreshing…</span>}
                            </div>
                            <div className="mt-4 flex flex-wrap gap-1.5">
                                <span className="rounded-md bg-accent-soft px-2 py-0.5 text-xs font-semibold text-accent">
                                    {job.jobLocationType}
                                </span>
                                <span className="rounded-md bg-bg px-2 py-0.5 text-xs font-medium text-muted ring-1 ring-inset ring-border">
                                    {job.jobType}
                                </span>
                                {job.jobCategory && (
                                    <span className="rounded-md bg-bg px-2 py-0.5 text-xs font-medium text-muted ring-1 ring-inset ring-border">
                                        {job.jobCategory}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </header>

            <main className={`mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 lg:px-8 ${canApply ? "pb-28 lg:pb-10" : ""}`}>
                <div className="grid gap-8 lg:grid-cols-[1fr_20rem] lg:gap-12">
                    <article className="min-w-0 space-y-10">
                        <DetailSection title="About this role">
                            <p className="whitespace-pre-wrap text-[0.9375rem] leading-relaxed text-ink/80">
                                {job.jobDescription || "The employer hasn't added a description yet."}
                            </p>
                        </DetailSection>

                        {responsibilities.length > 0 && (
                            <DetailSection title="What you'll do">
                                <BulletList items={responsibilities} />
                            </DetailSection>
                        )}

                        {requirements.length > 0 && (
                            <DetailSection title="What you'll need">
                                <BulletList items={requirements} />
                            </DetailSection>
                        )}

                        {job.jobSkills?.length > 0 && (
                            <DetailSection title="Skills">
                                <ul className="flex flex-wrap gap-2">
                                    {job.jobSkills.map((skill) => (
                                        <li
                                            key={skill}
                                            className="rounded-lg border border-border bg-surface px-3 py-1.5 text-sm font-medium text-ink"
                                        >
                                            {skill}
                                        </li>
                                    ))}
                                </ul>
                            </DetailSection>
                        )}
                    </article>

                    {/* Summary: everything needed to decide, next to the action */}
                    <aside className="lg:sticky lg:top-24 lg:self-start" aria-label="Job summary">
                        <div className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
                            {salary && (
                                <div className="mb-5 border-b border-border pb-5">
                                    <p className="text-xs font-medium text-muted">Salary</p>
                                    <p className="mt-1 font-display text-xl font-semibold text-ink">{salary}</p>
                                </div>
                            )}

                            <dl className="space-y-3.5 text-sm">
                                <Fact icon={FiBriefcase} label="Job type" value={job.jobType} />
                                <Fact icon={FiGlobe} label="Work type" value={job.jobLocationType} />
                                <Fact icon={FiMapPin} label="Location" value={job.jobLocation} />
                                {job.jobCategory && <Fact icon={FiLayers} label="Category" value={job.jobCategory} />}
                                <Fact
                                    icon={FiCalendar}
                                    label={jobOpen ? "Apply by" : "Closed"}
                                    value={
                                        <>
                                            {formatDate(job.expireAt)}
                                            {jobOpen && daysLeft <= 7 && (
                                                <span className="ml-1.5 text-xs font-semibold text-warning">
                                                    ({daysLeft <= 1 ? "last day" : `${daysLeft} days left`})
                                                </span>
                                            )}
                                        </>
                                    }
                                />
                            </dl>

                            <div className="mt-6 space-y-2.5">
                                {applyControl}
                                <div className="flex gap-2">
                                    <div className="flex-1 [&>button]:w-full">
                                        <SaveJobButton jobId={job._id} variant="button" />
                                    </div>
                                    <button
                                        type="button"
                                        onClick={handleShare}
                                        aria-label="Share this job"
                                        className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-muted transition-colors hover:border-ink/25 hover:text-ink cursor-pointer"
                                    >
                                        <FiShare2 size={17} aria-hidden="true" />
                                    </button>
                                </div>
                                <p className="h-4 text-center text-xs font-medium text-accent" aria-live="polite">
                                    {shareHint}
                                </p>
                            </div>
                        </div>

                        <div className="mt-4 rounded-2xl border border-border bg-surface p-5 sm:p-6">
                            <p className="text-xs font-medium text-muted">About the company</p>
                            <p className="mt-1 font-semibold text-ink">{job.companyName}</p>
                            {job.companyLocation && <p className="mt-0.5 text-sm text-muted">{job.companyLocation}</p>}
                        </div>
                    </aside>
                </div>
            </main>

            {/* Phones: keep the main action in reach while reading */}
            {canApply && (
                <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-surface/95 px-4 py-3 backdrop-blur lg:hidden">
                    <div className="mx-auto flex max-w-xl items-center gap-3">
                        <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-semibold text-ink">{job.jobTitle}</p>
                            <p className="truncate text-xs text-muted">{salary || job.companyName}</p>
                        </div>
                        <Button
                            type="button"
                            variant="primary"
                            size="md"
                            onClick={openApply}
                            loading={checkingApplied}
                            loadingText="Checking…"
                        >
                            {user ? "Apply now" : "Log in to apply"}
                        </Button>
                    </div>
                </div>
            )}

            <Footer />

            <Modal
                open={showApplyModal}
                onClose={() => setShowApplyModal(false)}
                busy={applying}
                size="md"
                title="Apply to this role"
                description={
                    <>
                        {job.jobTitle} at {job.companyName}. The employer sees your profile and this note.
                    </>
                }
                footer={
                    <>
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
                            loadingText="Sending…"
                            onClick={submitApplication}
                        >
                            Send application
                        </Button>
                    </>
                }
            >
                <label htmlFor="cover-letter" className="block text-sm font-semibold text-ink">
                    Cover letter <span className="font-normal text-muted">(optional)</span>
                </label>
                <textarea
                    id="cover-letter"
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    rows={7}
                    maxLength={COVER_LETTER_MAX}
                    aria-describedby="cover-letter-count"
                    placeholder="A few lines on why you're a good fit: a relevant project, a skill from the list, what draws you to the team."
                    className="mt-2 w-full resize-y rounded-xl border border-border bg-surface px-3.5 py-3 text-sm leading-relaxed text-ink outline-none transition-colors placeholder:text-muted/70 hover:border-ink/20 focus:border-accent"
                />
                <p id="cover-letter-count" className="mt-1.5 text-right text-xs text-muted">
                    {coverLetter.length} / {COVER_LETTER_MAX}
                </p>
            </Modal>
        </div>
    );
};

const DetailSection = ({ title, children }: { title: string; children: ReactNode }) => (
    <section>
        <h2 className="mb-4 font-display text-xl font-semibold text-ink">{title}</h2>
        {children}
    </section>
);

const BulletList = ({ items }: { items: string[] }) => (
    <ul className="space-y-3">
        {items.map((item, i) => (
            <li key={`${i}-${item}`} className="flex gap-3 text-[0.9375rem] leading-relaxed text-ink/80">
                <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-accent" aria-hidden="true" />
                <span>{item}</span>
            </li>
        ))}
    </ul>
);

const Fact = ({
    icon: Icon,
    label,
    value,
}: {
    icon: typeof FiBriefcase;
    label: string;
    value: ReactNode;
}) => (
    <div className="flex items-start gap-3">
        <Icon size={16} className="mt-0.5 shrink-0 text-muted" aria-hidden="true" />
        <div className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3">
            <dt className="text-muted">{label}</dt>
            <dd className="text-right font-medium text-ink">{value}</dd>
        </div>
    </div>
);

export default JobDetails;
