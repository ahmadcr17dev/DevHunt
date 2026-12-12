import { useState, useEffect, useCallback } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { API } from "../config/api";
import { FiSearch, FiMapPin, FiBriefcase, FiFilter, FiX } from "react-icons/fi";
import Navbar from "./Navbar";
import JobCard from "./JobCard";
import { CATEGORIES, JOB_TYPES, LOCATION_TYPES, SORT_OPTIONS, type Job } from "../constants/job";

type Filters = {
    search: string;
    location: string;
    jobType: string;
    jobCategory: string;
    jobLocationType: string;
    sort: string;
};

const emptyFilters: Filters = {
    search: "",
    location: "",
    jobType: "",
    jobCategory: "",
    jobLocationType: "",
    sort: "newest",
};

const PAGE_SIZE = 10;

const JobPage = () => {
    const navigate = useNavigate();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [filters, setFilters] = useState<Filters>(emptyFilters);
    const [appliedFilters, setAppliedFilters] = useState<Filters>(emptyFilters);
    const [total, setTotal] = useState(0);
    const [hasMore, setHasMore] = useState(false);

    const fetchJobs = useCallback(
        async (active: Filters, skip = 0, append = false) => {
            try {
                if (append) setLoadingMore(true);
                else {
                    setLoading(true);
                    setError(null);
                }

                const params = new URLSearchParams();
                if (active.search.trim()) params.set("search", active.search.trim());
                if (active.location.trim()) params.set("location", active.location.trim());
                if (active.sort && active.sort !== "newest") params.set("sort", active.sort);
                if (active.jobType) params.set("jobType", active.jobType);
                if (active.jobLocationType) {
                    params.set("jobLocationType", active.jobLocationType);
                }
                if (active.jobCategory) {
                    params.set("jobCategory", active.jobCategory);
                }
                params.set("skip", String(skip));
                params.set("limit", String(PAGE_SIZE));

                const res = await axios.get(
                    `${API.getAllJobs}?${params.toString()}`
                );

                const nextJobs = (res.data.jobs || []) as Job[];
                setJobs((prev) => (append ? [...prev, ...nextJobs] : nextJobs));
                setTotal(typeof res.data.total === "number" ? res.data.total : 0);
                setHasMore(Boolean(res.data.hasMore));
            } catch (err) {
                console.error("Failed to fetch jobs:", err);
                if (!append) {
                    setError("Could not load jobs. Please try again.");
                    setJobs([]);
                    setTotal(0);
                    setHasMore(false);
                }
            } finally {
                if (append) setLoadingMore(false);
                else setLoading(false);
            }
        },
        []
    );

    useEffect(() => {
        void fetchJobs(appliedFilters, 0, false);
    }, [appliedFilters, fetchJobs]);

    const updateFilter = (key: keyof Filters, value: string) => {
        setFilters((prev) => ({ ...prev, [key]: value }));
    };

    const applyFilters = () => {
        setAppliedFilters({ ...filters });
    };

    const clearFilters = () => {
        setFilters(emptyFilters);
        setAppliedFilters(emptyFilters);
    };

    const loadMore = () => {
        if (loading || loadingMore || !hasMore) return;
        void fetchJobs(appliedFilters, jobs.length, true);
    };

    const openJob = (job: Job) => {
        navigate(`/jobdetail/${job._id}`, { state: { job } });
    };

    const fieldClass =
        "w-full rounded-lg border border-border bg-surface px-3 py-2.5 text-sm text-ink placeholder:text-muted/70 outline-none transition-colors focus:border-accent";

    return (
        <>
            <Navbar />
            <div className="min-h-screen bg-bg pt-20">
                <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
                    {/* Header */}
                    <div className="mb-8">
                        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                            Find Your Next Role
                        </h1>
                        <p className="mt-2 text-muted">
                            {loading
                                ? "Searching open positions…"
                                : `${total} job${total === 1 ? "" : "s"} available`}
                        </p>
                    </div>

                    {/* Search bar — Indeed-like */}
                    <div className="mb-6 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
                        <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
                            <div className="relative">
                                <FiSearch
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                                    size={18}
                                />
                                <input
                                    type="text"
                                    placeholder="Job title, keywords, or company"
                                    value={filters.search}
                                    onChange={(e) =>
                                        updateFilter("search", e.target.value)
                                    }
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") applyFilters();
                                    }}
                                    className={`${fieldClass} pl-10`}
                                />
                            </div>
                            <div className="relative">
                                <FiMapPin
                                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                                    size={18}
                                />
                                <input
                                    type="text"
                                    placeholder="City, region, or remote"
                                    value={filters.location}
                                    onChange={(e) =>
                                        updateFilter("location", e.target.value)
                                    }
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") applyFilters();
                                    }}
                                    className={`${fieldClass} pl-10`}
                                />
                            </div>
                            <button
                                type="button"
                                onClick={applyFilters}
                                className="inline-flex items-center justify-center rounded-lg bg-accent px-6 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover cursor-pointer"
                            >
                                Find jobs
                            </button>
                        </div>
                    </div>

                    <div className="grid gap-6 lg:grid-cols-4">
                        {/* Filters */}
                        <aside className="lg:col-span-1">
                            <div className="sticky top-24 rounded-2xl border border-border bg-surface p-5">
                                <div className="mb-5 flex items-center justify-between">
                                    <h2 className="flex items-center gap-2 text-sm font-semibold text-ink">
                                        <FiFilter size={16} />
                                        Filters
                                    </h2>
                                    <button
                                        type="button"
                                        onClick={clearFilters}
                                        className="inline-flex items-center gap-1 text-xs font-medium text-muted transition-colors hover:text-accent cursor-pointer"
                                    >
                                        <FiX size={12} />
                                        Clear
                                    </button>
                                </div>

                                <div className="space-y-5">
                                    <div>
                                        <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-muted">
                                            Job type
                                        </label>
                                        <select
                                            value={filters.jobType}
                                            onChange={(e) =>
                                                updateFilter("jobType", e.target.value)
                                            }
                                            className={fieldClass}
                                        >
                                            <option value="">All types</option>
                                            {JOB_TYPES.map((t) => (
                                                <option key={t} value={t}>
                                                    {t}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-muted">
                                            Category
                                        </label>
                                        <select
                                            value={filters.jobCategory}
                                            onChange={(e) =>
                                                updateFilter(
                                                    "jobCategory",
                                                    e.target.value
                                                )
                                            }
                                            className={fieldClass}
                                        >
                                            <option value="">All categories</option>
                                            {CATEGORIES.map((cat) => (
                                                <option key={cat} value={cat}>
                                                    {cat}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <div>
                                        <label className="mb-2 block text-xs font-semibold uppercase tracking-wide text-muted">
                                            Work type
                                        </label>
                                        <select
                                            value={filters.jobLocationType}
                                            onChange={(e) =>
                                                updateFilter(
                                                    "jobLocationType",
                                                    e.target.value
                                                )
                                            }
                                            className={fieldClass}
                                        >
                                            <option value="">All</option>
                                            {LOCATION_TYPES.map((t) => (
                                                <option key={t} value={t}>
                                                    {t}
                                                </option>
                                            ))}
                                        </select>
                                    </div>

                                    <button
                                        type="button"
                                        onClick={applyFilters}
                                        className="w-full rounded-lg border border-accent bg-accent-soft px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:bg-accent hover:text-white cursor-pointer"
                                    >
                                        Apply filters
                                    </button>
                                </div>
                            </div>
                        </aside>

                        {/* Results */}
                        <section className="lg:col-span-3">
                            {loading ? (
                                <div className="space-y-4">
                                    {[0, 1, 2].map((i) => (
                                        <div
                                            key={i}
                                            className="animate-pulse rounded-2xl border border-border bg-surface p-6"
                                        >
                                            <div className="mb-3 h-5 w-2/3 rounded bg-border" />
                                            <div className="mb-4 h-4 w-1/3 rounded bg-border" />
                                            <div className="h-4 w-1/2 rounded bg-border" />
                                        </div>
                                    ))}
                                </div>
                            ) : error ? (
                                <div className="rounded-2xl border border-border bg-surface px-6 py-16 text-center">
                                    <FiBriefcase
                                        className="mx-auto mb-4 text-muted"
                                        size={40}
                                    />
                                    <h3 className="font-display text-xl font-semibold text-ink">
                                        Something Went Wrong
                                    </h3>
                                    <p className="mt-2 text-sm text-muted">{error}</p>
                                    <button
                                        type="button"
                                        onClick={() => fetchJobs(appliedFilters)}
                                        className="mt-6 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover cursor-pointer"
                                    >
                                        Try again
                                    </button>
                                </div>
                            ) : jobs.length === 0 ? (
                                <div className="rounded-2xl border border-border bg-surface px-6 py-16 text-center">
                                    <FiBriefcase
                                        className="mx-auto mb-4 text-muted"
                                        size={40}
                                    />
                                    <h3 className="font-display text-xl font-semibold text-ink">
                                        No Jobs Found
                                    </h3>
                                    <p className="mt-2 text-sm text-muted">
                                        Try adjusting your search or filters.
                                    </p>
                                    <button
                                        type="button"
                                        onClick={clearFilters}
                                        className="mt-6 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover cursor-pointer"
                                    >
                                        Clear filters
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-3">
                                        <p className="text-sm text-muted">
                                            Showing{" "}
                                            <span className="font-medium text-ink">
                                                {jobs.length}
                                            </span>{" "}
                                            of {total}
                                        </p>
                                        <label className="flex items-center gap-2 text-sm text-muted">
                                            Sort by
                                            <select
                                                value={appliedFilters.sort}
                                                onChange={(e) => {
                                                    const sort = e.target.value;
                                                    setFilters((prev) => ({ ...prev, sort }));
                                                    setAppliedFilters((prev) => ({ ...prev, sort }));
                                                }}
                                                className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm text-ink outline-none focus:border-accent"
                                            >
                                                {SORT_OPTIONS.map((o) => (
                                                    <option key={o.value} value={o.value}>
                                                        {o.label}
                                                    </option>
                                                ))}
                                            </select>
                                        </label>
                                    </div>
                                    {jobs.map((job) => (
                                        <JobCard
                                            key={job._id}
                                            job={job}
                                            onOpen={() => openJob(job)}
                                        />
                                    ))}

                                    {hasMore && (
                                        <div className="pt-4 text-center">
                                            <button
                                                type="button"
                                                onClick={loadMore}
                                                disabled={loadingMore}
                                                className="inline-flex min-w-40 items-center justify-center rounded-lg border border-[#0E7C7B]/35 bg-[#E7F4F3] px-5 py-2.5 text-sm font-semibold text-[#0E7C7B] transition-colors hover:bg-accent hover:text-white cursor-pointer disabled:cursor-wait disabled:opacity-70"
                                            >
                                                {loadingMore
                                                    ? "Loading…"
                                                    : "Load more"}
                                            </button>
                                        </div>
                                    )}

                                    {!hasMore && jobs.length > 0 && (
                                        <p className="pt-2 text-center text-xs text-muted">
                                            You&apos;ve reached the end of results
                                        </p>
                                    )}
                                </div>
                            )}
                        </section>
                    </div>
                </div>
            </div>
        </>
    );
};

export default JobPage;
