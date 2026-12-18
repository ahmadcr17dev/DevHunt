import { useEffect, useState } from "react";
import axios from "axios";
import { NavLink, useNavigate } from "react-router-dom";
import { FiArrowRight, FiMapPin, FiSearch } from "react-icons/fi";
import { API } from "../config/api";
import { formatSalary, type Job } from "../constants/job";
import { categoryIcon } from "../constants/categoryIcons";
import { timeAgo } from "../utils/format";

const POPULAR = ["React", "Node.js", "DevOps", "Flutter", "Data Science", "Cybersecurity"];

/** Landing hero: a real search, and a live preview of the newest openings. */
const HeroSection = () => {
    const navigate = useNavigate();
    const [keyword, setKeyword] = useState("");
    const [place, setPlace] = useState("");
    const [latest, setLatest] = useState<Job[] | null>(null);
    const [total, setTotal] = useState<number | null>(null);

    useEffect(() => {
        let cancelled = false;
        axios
            .get(`${API.getAllJobs}?limit=4`)
            .then((res) => {
                if (cancelled) return;
                setLatest(res.data?.jobs || []);
                setTotal(typeof res.data?.total === "number" ? res.data.total : null);
            })
            .catch(() => !cancelled && setLatest([]));
        return () => {
            cancelled = true;
        };
    }, []);

    const search = (e: React.FormEvent) => {
        e.preventDefault();
        const params = new URLSearchParams();
        if (keyword.trim()) params.set("q", keyword.trim());
        if (place.trim()) params.set("location", place.trim());
        const query = params.toString();
        navigate(`/jobspage${query ? `?${query}` : ""}`);
    };

    return (
        <section className="relative overflow-hidden pt-16">
            <div className="pointer-events-none absolute inset-0" aria-hidden="true">
                <div className="hero-atmosphere absolute inset-0" />
                <div className="hero-grid absolute inset-0" />
            </div>

            <div className="relative mx-auto grid max-w-6xl items-center gap-12 px-4 pb-20 pt-14 sm:px-6 sm:pt-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16 lg:px-8 lg:pb-28">
                <div className="hero-fade-1 min-w-0">
                    <p className="inline-flex items-center gap-2 rounded-full border border-accent/20 bg-surface/80 px-3 py-1 text-xs font-semibold text-accent shadow-card backdrop-blur">
                        <span className="size-1.5 rounded-full bg-accent" aria-hidden="true" />
                        {total !== null ? `${total} open IT roles right now` : "IT jobs only"}
                    </p>

                    <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.1] tracking-tight text-ink sm:text-5xl lg:text-6xl">
                        Find work that fits <span className="text-accent">how you build.</span>
                    </h1>
                    <p className="mt-5 max-w-xl text-base leading-relaxed text-muted sm:text-lg">
                        DevHunt is a job board for IT roles only: clear listings, real salary ranges and a simple way
                        to track every application.
                    </p>

                    <form
                        onSubmit={search}
                        role="search"
                        className="mt-8 flex flex-col gap-2 rounded-2xl border border-border bg-surface p-2 shadow-raised sm:flex-row sm:items-center"
                    >
                        <label className="relative flex-1">
                            <span className="sr-only">Job title, skill or company</span>
                            <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={18} aria-hidden="true" />
                            <input
                                value={keyword}
                                onChange={(e) => setKeyword(e.target.value)}
                                placeholder="Job title, skill or company"
                                className="w-full rounded-xl bg-transparent py-3 pl-11 pr-3 text-sm text-ink outline-none placeholder:text-muted/80"
                            />
                        </label>
                        <span className="hidden h-8 w-px bg-border sm:block" aria-hidden="true" />
                        <label className="relative sm:w-48">
                            <span className="sr-only">Location</span>
                            <FiMapPin className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={18} aria-hidden="true" />
                            <input
                                value={place}
                                onChange={(e) => setPlace(e.target.value)}
                                placeholder="City or remote"
                                className="w-full rounded-xl bg-transparent py-3 pl-11 pr-3 text-sm text-ink outline-none placeholder:text-muted/80"
                            />
                        </label>
                        <button
                            type="submit"
                            className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover cursor-pointer"
                        >
                            Search jobs
                        </button>
                    </form>

                    <div className="mt-5 flex flex-wrap items-center gap-2 text-sm">
                        <span className="text-muted">Popular:</span>
                        {POPULAR.map((term) => (
                            <NavLink
                                key={term}
                                to={`/jobspage?q=${encodeURIComponent(term)}`}
                                className="rounded-full border border-border bg-surface/80 px-3 py-1 text-xs font-medium text-ink transition-colors hover:border-accent hover:text-accent"
                            >
                                {term}
                            </NavLink>
                        ))}
                    </div>
                </div>

                <LatestBoard jobs={latest} total={total} />
            </div>
        </section>
    );
};

/** Real newest jobs, so the first screen already shows what the product is. */
const LatestBoard = ({ jobs, total }: { jobs: Job[] | null; total: number | null }) => (
    <div className="hero-fade-2 relative min-w-0">
        <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-accent/10 blur-2xl" aria-hidden="true" />
        <div className="rounded-2xl border border-border bg-surface/95 shadow-overlay backdrop-blur">
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
                <p className="text-sm font-semibold text-ink">Latest openings</p>
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-accent">
                    <span className="relative flex size-2">
                        <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent/60" />
                        <span className="relative inline-flex size-2 rounded-full bg-accent" />
                    </span>
                    Live
                </span>
            </div>

            <ul className="divide-y divide-border">
                {jobs === null &&
                    [0, 1, 2, 3].map((i) => (
                        <li key={i} className="flex animate-pulse items-center gap-3 px-5 py-4">
                            <div className="size-10 rounded-xl bg-border/70" />
                            <div className="flex-1 space-y-2">
                                <div className="h-3.5 w-2/3 rounded bg-border/70" />
                                <div className="h-3 w-1/3 rounded bg-border/70" />
                            </div>
                        </li>
                    ))}

                {jobs?.length === 0 && (
                    <li className="px-5 py-10 text-center text-sm text-muted">New roles are posted every day. Check back soon.</li>
                )}

                {jobs?.map((job) => {
                    const Icon = categoryIcon(job.jobCategory);
                    return (
                        <li key={job._id}>
                            <NavLink
                                to={`/jobdetail/${job._id}`}
                                state={{ job }}
                                className="group flex items-center gap-3 rounded-none px-5 py-4 transition-colors hover:bg-bg"
                            >
                                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-accent">
                                    <Icon size={18} aria-hidden="true" />
                                </span>
                                <span className="min-w-0 flex-1">
                                    <span className="block truncate text-sm font-semibold text-ink group-hover:text-accent">
                                        {job.jobTitle}
                                    </span>
                                    <span className="mt-0.5 block truncate text-xs text-muted">
                                        {job.companyName} · {job.jobLocationType} · {timeAgo(job.createdAt)}
                                    </span>
                                </span>
                                <span className="hidden shrink-0 text-right text-xs font-semibold text-ink sm:block">
                                    {formatSalary(job.minSalary, job.maxSalary, job.salaryCurrency, job.salaryType)
                                        .split(" / ")[0]}
                                </span>
                            </NavLink>
                        </li>
                    );
                })}
            </ul>

            <NavLink
                to="/jobspage"
                className="flex items-center justify-center gap-2 rounded-b-2xl border-t border-border px-5 py-3.5 text-sm font-semibold text-accent transition-colors hover:bg-accent-soft/50"
            >
                {total ? `See all ${total} jobs` : "Browse all jobs"}
                <FiArrowRight size={15} aria-hidden="true" />
            </NavLink>
        </div>
    </div>
);

export default HeroSection;
