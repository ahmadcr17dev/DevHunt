import { useEffect, useState } from "react";
import axios from "axios";
import { NavLink } from "react-router-dom";
import { API } from "../config/api";
import { FiAlertCircle } from "react-icons/fi";
import PageHeader from "./ui/PageHeader";
import { APPLICATION_STATUS_META } from "../constants/status";
import EmptyState from "./ui/EmptyState";

type Stats = {
  jobs: { total: number; active: number; closed: number; expired: number };
  applications: {
    total: number;
    pending: number;
    reviewed: number;
    accepted: number;
    rejected: number;
  };
  applicantsPerJob: Record<string, number>;
};

type JobLite = { _id: string; jobTitle: string; status: "active" | "closed" };

const STATUS_ROWS = [
  { key: "pending", label: "Pending" },
  { key: "reviewed", label: "Reviewed" },
  { key: "accepted", label: "Accepted" },
  { key: "rejected", label: "Rejected" },
] as const;

/** One labelled horizontal bar: single series, so identity comes from the text label, not color. */
const BarRow = ({
  label,
  value,
  max,
  total,
  to,
  color = "bg-accent",
}: {
  label: string;
  value: number;
  max: number;
  total: number;
  to?: string;
  /** Bar colour; status rows reuse the status dot colours so meaning matches the badges */
  color?: string;
}) => {
  const pct = total > 0 ? Math.round((value / total) * 100) : 0;
  const width = max > 0 ? Math.max((value / max) * 100, value > 0 ? 2 : 0) : 0;
  const name = to ? (
    <NavLink to={to} className="truncate text-ink hover:text-accent">
      {label}
    </NavLink>
  ) : (
    <span className="truncate text-ink">{label}</span>
  );

  return (
    <li
      className="grid grid-cols-[minmax(0,9rem)_1fr_4.5rem] items-center gap-3 py-1.5 text-sm sm:grid-cols-[minmax(0,14rem)_1fr_5rem]"
      title={`${label}: ${value} (${pct}%)`}
    >
      {name}
      <div className="h-3 w-full rounded-r-sm bg-bg">
        <div
          className={`h-3 rounded-r-sm ${color} transition-[width] duration-500`}
          style={{ width: `${width}%` }}
        />
      </div>
      <span className="text-right tabular-nums text-ink">
        {value}
        <span className="ml-1 text-xs text-muted">{pct}%</span>
      </span>
    </li>
  );
};

const EmployerStatistics = () => {
  const [stats, setStats] = useState<Stats | null>(null);
  const [jobs, setJobs] = useState<JobLite[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([
      axios.get(API.employerStats, { withCredentials: true }),
      axios.get(API.getMyJobs, { withCredentials: true }),
    ])
      .then(([statsRes, jobsRes]) => {
        if (cancelled) return;
        setStats(statsRes.data?.stats ?? null);
        setJobs(jobsRes.data?.jobs ?? []);
      })
      .catch(() => {
        // The empty `stats` renders the error state
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const tiles = stats
    ? [
        { label: "Total jobs", value: stats.jobs.total },
        { label: "Active jobs", value: stats.jobs.active },
        { label: "Closed jobs", value: stats.jobs.closed },
        { label: "Expired jobs", value: stats.jobs.expired },
        { label: "Applications", value: stats.applications.total },
      ]
    : [];

  const statusMax = stats ? Math.max(...STATUS_ROWS.map((r) => stats.applications[r.key])) : 0;

  const perJob = stats
    ? jobs
        .map((j) => ({ ...j, count: stats.applicantsPerJob[j._id] ?? 0 }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 8)
    : [];
  const perJobMax = perJob.reduce((m, j) => Math.max(m, j.count), 0);

  return (
    <>
      <PageHeader
        width="4xl"
        eyebrow="Insights"
        title="Statistics"
        description="Your listings, and how candidates are moving through them."
      />

      <div className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        {loading && (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-5" aria-hidden="true">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-24 animate-pulse rounded-2xl border border-border bg-surface" />
            ))}
          </div>
        )}

        {!loading && !stats && (
          <EmptyState
            tone="error"
            icon={FiAlertCircle}
            title="We couldn't load your statistics"
            description="Check your connection and reload the page."
          />
        )}

        {!loading && stats && (
          <>
            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
              {tiles.map((t) => (
                <div key={t.label} className="rounded-2xl border border-border bg-surface px-4 py-5 shadow-card">
                  <dt className="text-xs font-medium text-muted">{t.label}</dt>
                  <dd className="mt-1 font-display text-3xl font-semibold tabular-nums text-ink">{t.value}</dd>
                </div>
              ))}
            </dl>

            <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
              <h2 className="font-display text-lg font-semibold text-ink">Applications by status</h2>
              {stats.applications.total === 0 ? (
                <p className="mt-3 text-sm text-muted">No applications yet.</p>
              ) : (
                <ul className="mt-3">
                  {STATUS_ROWS.map((r) => (
                    <BarRow
                      key={r.key}
                      label={r.label}
                      color={APPLICATION_STATUS_META[r.key].dot}
                      value={stats.applications[r.key]}
                      max={statusMax}
                      total={stats.applications.total}
                    />
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
              <h2 className="font-display text-lg font-semibold text-ink">Applicants per job</h2>
              {perJob.length === 0 ? (
                <p className="mt-3 text-sm text-muted">
                  No jobs yet.{" "}
                  <NavLink to="/employer/createjob" className="font-medium text-accent hover:text-accent-hover">
                    Post your first job
                  </NavLink>
                </p>
              ) : (
                <ul className="mt-3">
                  {perJob.map((j) => (
                    <BarRow
                      key={j._id}
                      label={j.jobTitle + (j.status === "closed" ? " (closed)" : "")}
                      value={j.count}
                      max={perJobMax}
                      total={stats.applications.total}
                      to={`/employer/jobs/${j._id}/applicants`}
                    />
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </>
  );
};

export default EmployerStatistics;
