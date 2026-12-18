import { useCallback, useEffect, useState, type FormEvent } from "react";
import axios from "axios";
import { useSearchParams } from "react-router-dom";
import { FiAlertCircle, FiMapPin, FiSearch, FiSliders, FiX } from "react-icons/fi";
import { API } from "../config/api";
import Navbar from "./Navbar";
import Footer from "./Footer";
import JobCard from "./JobCard";
import EmptyState from "./ui/EmptyState";
import { CATEGORIES, JOB_TYPES, LOCATION_TYPES, SORT_OPTIONS, type Job } from "../constants/job";

const PAGE_SIZE = 10;

type Results = { key: string; jobs: Job[]; total: number; hasMore: boolean; error: boolean };

/** URL keys, so every search can be shared, bookmarked and reached with Back. */
const FILTERS = [
    { key: "category", api: "jobCategory", label: "Category", all: "All categories", options: CATEGORIES },
    { key: "type", api: "jobType", label: "Job type", all: "All job types", options: JOB_TYPES },
    { key: "work", api: "jobLocationType", label: "Work type", all: "Remote, onsite or hybrid", options: LOCATION_TYPES },
] as const;

const FIELD =
    "w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors placeholder:text-muted/80 hover:border-ink/20 focus:border-accent";

const JobPage = () => {
    const [params, setParams] = useSearchParams();
    const q = params.get("q") || "";
    const location = params.get("location") || "";
    const sort = params.get("sort") || "newest";

    // Text fields apply on submit; keep drafts in sync when the URL changes (Back, chips, clear)
    const [draftQ, setDraftQ] = useState(q);
    const [draftLocation, setDraftLocation] = useState(location);
    const [syncedFrom, setSyncedFrom] = useState({ q, location });
    if (syncedFrom.q !== q || syncedFrom.location !== location) {
        setSyncedFrom({ q, location });
        setDraftQ(q);
        setDraftLocation(location);
    }

    const [attempt, setAttempt] = useState(0);
    const queryString = params.toString();
    const requestKey = `${queryString}#${attempt}`;

    // Results remember which request they answer, so "loading" is derived instead of toggled in the effect
    const [result, setResult] = useState<Results>({ key: "", jobs: [], total: 0, hasMore: false, error: false });
    const loading = result.key !== requestKey;
    const { jobs, total, hasMore, error } = result;
    const [loadingMore, setLoadingMore] = useState(false);
    const [filtersOpen, setFiltersOpen] = useState(false);

    const fetchJobs = useCallback(
        async (skip: number) => {
            const current = new URLSearchParams(queryString);
            const api = new URLSearchParams();
            if (current.get("q")) api.set("search", current.get("q")!);
            if (current.get("location")) api.set("location", current.get("location")!);
            if (current.get("sort") && current.get("sort") !== "newest") api.set("sort", current.get("sort")!);
            for (const f of FILTERS) {
                const v = current.get(f.key);
                if (v) api.set(f.api, v);
            }
            api.set("skip", String(skip));
            api.set("limit", String(PAGE_SIZE));
            const res = await axios.get(`${API.getAllJobs}?${api}`);
            return {
                jobs: (res.data.jobs || []) as Job[],
                total: typeof res.data.total === "number" ? res.data.total : 0,
                hasMore: Boolean(res.data.hasMore),
            };
        },
        [queryString]
    );

    useEffect(() => {
        let cancelled = false;
        fetchJobs(0).then(
            (r) => !cancelled && setResult({ key: requestKey, ...r, error: false }),
            () => !cancelled && setResult({ key: requestKey, jobs: [], total: 0, hasMore: false, error: true })
        );
        return () => {
            cancelled = true;
        };
    }, [fetchJobs, requestKey]);

    const loadMore = async () => {
        setLoadingMore(true);
        try {
            const r = await fetchJobs(jobs.length);
            setResult((prev) =>
                prev.key === requestKey ? { ...prev, jobs: [...prev.jobs, ...r.jobs], hasMore: r.hasMore } : prev
            );
        } catch {
            // Keep the button so the person can retry
        } finally {
            setLoadingMore(false);
        }
    };

    const update = (changes: Record<string, string>) => {
        const next = new URLSearchParams(params);
        for (const [k, v] of Object.entries(changes)) {
            if (v) next.set(k, v);
            else next.delete(k);
        }
        setParams(next);
    };

    const submitSearch = (e: FormEvent) => {
        e.preventDefault();
        update({ q: draftQ.trim(), location: draftLocation.trim() });
    };

    const chips = [
        q && { key: "q", label: `“${q}”` },
        location && { key: "location", label: location },
        ...FILTERS.map((f) => params.get(f.key) && { key: f.key, label: params.get(f.key)! }),
    ].filter(Boolean) as { key: string; label: string }[];

    const clearAll = () => setParams(sort !== "newest" ? { sort } : {});
    const activeFilterCount = FILTERS.filter((f) => params.get(f.key)).length;

    return (
        <div className="flex min-h-dvh flex-col bg-bg">
            <Navbar />

            <header className="relative overflow-hidden border-b border-border bg-surface pt-16">
                <div className="page-wash pointer-events-none absolute inset-0" aria-hidden="true" />
                <div className="relative mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Find jobs</p>
                    <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                        Find your next IT role
                    </h1>

                    <form onSubmit={submitSearch} role="search" className="mt-6 grid gap-2 md:grid-cols-[1fr_16rem_auto]">
                        <label className="relative">
                            <span className="sr-only">Job title, skill or company</span>
                            <FiSearch className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={17} aria-hidden="true" />
                            <input
                                type="search"
                                value={draftQ}
                                onChange={(e) => setDraftQ(e.target.value)}
                                placeholder="Job title, skill or company"
                                className={`${FIELD} py-3 pl-10`}
                            />
                        </label>
                        <label className="relative">
                            <span className="sr-only">Location</span>
                            <FiMapPin className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" size={17} aria-hidden="true" />
                            <input
                                type="search"
                                value={draftLocation}
                                onChange={(e) => setDraftLocation(e.target.value)}
                                placeholder="City or remote"
                                className={`${FIELD} py-3 pl-10`}
                            />
                        </label>
                        <button
                            type="submit"
                            className="rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-white shadow-card transition-colors hover:bg-accent-hover cursor-pointer"
                        >
                            Search
                        </button>
                    </form>
                </div>
            </header>

            <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
                <div className="grid gap-8 lg:grid-cols-[16rem_1fr]">
                    {/* Filters: a sidebar on desktop, a toggled panel on phones so results come first */}
                    <aside aria-label="Filters">
                        <button
                            type="button"
                            onClick={() => setFiltersOpen((v) => !v)}
                            aria-expanded={filtersOpen}
                            aria-controls="job-filters"
                            className="flex w-full items-center justify-between rounded-xl border border-border bg-surface px-4 py-3 text-sm font-semibold text-ink lg:hidden cursor-pointer"
                        >
                            <span className="inline-flex items-center gap-2">
                                <FiSliders size={16} aria-hidden="true" />
                                Filters
                                {activeFilterCount > 0 && (
                                    <span className="rounded-full bg-accent px-2 text-xs leading-5 text-white">{activeFilterCount}</span>
                                )}
                            </span>
                            <span className="text-xs font-medium text-muted">{filtersOpen ? "Hide" : "Show"}</span>
                        </button>

                        <div
                            id="job-filters"
                            className={`${filtersOpen ? "mt-3 block" : "hidden"} rounded-2xl border border-border bg-surface p-5 shadow-card lg:sticky lg:top-24 lg:mt-0 lg:block`}
                        >
                            <div className="space-y-5">
                                {FILTERS.map((f) => (
                                    <div key={f.key}>
                                        <label htmlFor={`filter-${f.key}`} className="mb-1.5 block text-xs font-semibold text-ink">
                                            {f.label}
                                        </label>
                                        <select
                                            id={`filter-${f.key}`}
                                            value={params.get(f.key) || ""}
                                            onChange={(e) => update({ [f.key]: e.target.value })}
                                            className={FIELD}
                                        >
                                            <option value="">{f.all}</option>
                                            {f.options.map((o) => (
                                                <option key={o} value={o}>
                                                    {o}
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                ))}
                            </div>
                            {(chips.length > 0 || activeFilterCount > 0) && (
                                <button
                                    type="button"
                                    onClick={clearAll}
                                    className="mt-5 w-full rounded-xl border border-border px-4 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-bg cursor-pointer"
                                >
                                    Clear all
                                </button>
                            )}
                        </div>
                    </aside>

                    <section aria-labelledby="results-heading" className="min-w-0">
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <h2 id="results-heading" className="text-sm text-muted" aria-live="polite">
                                {loading ? (
                                    "Searching…"
                                ) : (
                                    <>
                                        <span className="font-semibold text-ink">{total}</span> {total === 1 ? "job" : "jobs"}
                                        {chips.length > 0 ? " match your search" : " open right now"}
                                    </>
                                )}
                            </h2>
                            <label className="flex items-center gap-2 text-sm text-muted">
                                Sort by
                                <select
                                    value={sort}
                                    onChange={(e) => update({ sort: e.target.value === "newest" ? "" : e.target.value })}
                                    className="rounded-lg border border-border bg-surface px-2.5 py-1.5 text-sm font-medium text-ink outline-none hover:border-ink/20 focus:border-accent"
                                >
                                    {SORT_OPTIONS.map((o) => (
                                        <option key={o.value} value={o.value}>
                                            {o.label}
                                        </option>
                                    ))}
                                </select>
                            </label>
                        </div>

                        {chips.length > 0 && (
                            <ul className="mb-5 flex flex-wrap gap-2" aria-label="Active filters">
                                {chips.map((chip) => (
                                    <li key={chip.key}>
                                        <button
                                            type="button"
                                            onClick={() => update({ [chip.key]: "" })}
                                            className="inline-flex items-center gap-1.5 rounded-full border border-accent/30 bg-accent-soft py-1 pl-3 pr-2 text-xs font-semibold text-accent transition-colors hover:border-accent cursor-pointer"
                                        >
                                            {chip.label}
                                            <FiX size={13} aria-hidden="true" />
                                            <span className="sr-only">Remove filter</span>
                                        </button>
                                    </li>
                                ))}
                            </ul>
                        )}

                        {loading ? (
                            <div className="space-y-3" aria-hidden="true">
                                {[0, 1, 2].map((i) => (
                                    <div key={i} className="animate-pulse rounded-2xl border border-border bg-surface p-6">
                                        <div className="flex gap-4">
                                            <div className="hidden size-12 rounded-xl bg-border/70 sm:block" />
                                            <div className="flex-1 space-y-3">
                                                <div className="h-5 w-2/3 rounded bg-border/70" />
                                                <div className="h-4 w-1/3 rounded bg-border/70" />
                                                <div className="h-4 w-1/2 rounded bg-border/70" />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        ) : error ? (
                            <EmptyState
                                tone="error"
                                icon={FiAlertCircle}
                                title="We couldn't load jobs"
                                description="Check your connection and try again."
                                action={
                                    <button
                                        type="button"
                                        onClick={() => setAttempt((n) => n + 1)}
                                        className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover cursor-pointer"
                                    >
                                        Try again
                                    </button>
                                }
                            />
                        ) : jobs.length === 0 ? (
                            <EmptyState
                                icon={FiSearch}
                                title="No jobs match your search"
                                description="Try a broader keyword, another location, or fewer filters."
                                action={
                                    chips.length > 0 ? (
                                        <button
                                            type="button"
                                            onClick={clearAll}
                                            className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover cursor-pointer"
                                        >
                                            Clear all filters
                                        </button>
                                    ) : undefined
                                }
                            />
                        ) : (
                            <>
                                <ul className="space-y-3">
                                    {jobs.map((job) => (
                                        <li key={job._id}>
                                            <JobCard job={job} />
                                        </li>
                                    ))}
                                </ul>

                                <div className="mt-8 text-center">
                                    {hasMore ? (
                                        <button
                                            type="button"
                                            onClick={loadMore}
                                            disabled={loadingMore}
                                            className="inline-flex min-w-44 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink shadow-card transition-colors hover:border-accent hover:text-accent cursor-pointer disabled:cursor-wait disabled:opacity-70"
                                        >
                                            {loadingMore && (
                                                <span className="size-3.5 animate-spin rounded-full border-2 border-current border-r-transparent" aria-hidden="true" />
                                            )}
                                            {loadingMore ? "Loading…" : `Show more jobs (${total - jobs.length} left)`}
                                        </button>
                                    ) : (
                                        <p className="text-xs text-muted">You&apos;ve seen all {total} jobs.</p>
                                    )}
                                </div>
                            </>
                        )}
                    </section>
                </div>
            </main>

            <Footer />
        </div>
    );
};

export default JobPage;
