import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { FiBriefcase, FiClock, FiArrowRight } from "react-icons/fi";
import Navbar from "./Navbar";
import { API } from "../config/api";
import { useToast } from "../context/useToast";

type ApplicationJob = {
  _id: string;
  jobTitle?: string;
  companyName?: string;
  companyLocation?: string;
  status?: string;
};

type Application = {
  _id: string;
  status: "pending" | "reviewed" | "rejected" | "accepted";
  createdAt: string;
  job: ApplicationJob | string | null;
};

const statusStyles: Record<Application["status"], string> = {
  pending: "border-accent/25 bg-accent-soft text-accent",
  reviewed: "border-sky-200 bg-sky-50 text-sky-800",
  accepted: "border-emerald-200 bg-emerald-50 text-emerald-800",
  rejected: "border-amber-200 bg-amber-50 text-amber-900",
};

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

const jobIdOf = (job: Application["job"]) => {
  if (!job) return null;
  if (typeof job === "string") return job;
  return job._id || null;
};

const MyApplications = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const res = await axios.get(API.myApplications, {
          withCredentials: true,
        });
        if (cancelled) return;
        setApplications(res.data?.applications || []);
      } catch {
        if (!cancelled) {
          setApplications([]);
          toast.error("Could not load your applications");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <Navbar />
      <div className="min-h-screen bg-bg pt-20">
        <section className="relative overflow-hidden border-b border-border">
          <div
            className="pointer-events-none absolute inset-0 opacity-90"
            aria-hidden="true"
            style={{
              background:
                "radial-gradient(ellipse 70% 60% at 90% 0%, rgba(14,124,123,0.12), transparent 55%), radial-gradient(ellipse 50% 40% at 0% 100%, rgba(231,244,243,0.85), transparent 50%)",
            }}
          />
          <div className="relative mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-12">
            <p className="text-sm font-medium text-accent">Applications</p>
            <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
              Your Applications
            </h1>
            <p className="mt-2 text-sm text-muted">
              {loading
                ? "Loading your submissions…"
                : `${applications.length} application${
                    applications.length === 1 ? "" : "s"
                  }`}
            </p>
          </div>
        </section>

        <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
          {loading && (
            <div className="animate-pulse space-y-3">
              <div className="h-20 rounded-xl bg-border/70" />
              <div className="h-20 rounded-xl bg-border/70" />
              <div className="h-20 rounded-xl bg-border/70" />
            </div>
          )}

          {!loading && applications.length === 0 && (
            <div className="rounded-2xl border border-border bg-surface px-6 py-12 text-center shadow-sm">
              <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
                <FiBriefcase size={22} />
              </div>
              <h2 className="font-display text-xl font-semibold text-ink">
                No applications yet
              </h2>
              <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
                When you apply to roles on DevHunt, they&apos;ll show up here with
                status and date.
              </p>
              <button
                type="button"
                onClick={() => navigate("/jobspage")}
                className="mt-6 inline-flex items-center gap-2 rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover cursor-pointer"
              >
                Browse jobs
                <FiArrowRight size={16} />
              </button>
            </div>
          )}

          {!loading && applications.length > 0 && (
            <ul className="space-y-3">
              {applications.map((app) => {
                const job = typeof app.job === "object" ? app.job : null;
                const id = jobIdOf(app.job);
                const title = job?.jobTitle || "Role unavailable";
                const company = job?.companyName || "Company unavailable";

                return (
                  <li key={app._id}>
                    <button
                      type="button"
                      disabled={!id}
                      onClick={() => id && navigate(`/jobdetail/${id}`)}
                      className="group flex w-full items-start justify-between gap-4 rounded-xl border border-border bg-surface px-4 py-4 text-left shadow-sm transition-all hover:border-accent/40 hover:shadow-md disabled:cursor-default disabled:opacity-70 sm:px-5 cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-display text-base font-semibold text-ink transition-colors group-hover:text-accent sm:text-lg">
                          {title}
                        </p>
                        <p className="mt-1 truncate text-sm text-muted">{company}</p>
                        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-muted">
                          <FiClock size={12} />
                          Applied {formatDate(app.createdAt)}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 rounded-md border px-2.5 py-1 text-[0.6875rem] font-semibold capitalize ${
                          statusStyles[app.status] || statusStyles.pending
                        }`}
                      >
                        {app.status}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </>
  );
};

export default MyApplications;
