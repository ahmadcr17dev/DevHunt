import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import {
  FiArrowLeft,
  FiUsers,
  FiChevronDown,
  FiMail,
  FiPhone,
  FiMapPin,
  FiLinkedin,
  FiGlobe,
} from "react-icons/fi";
import { API } from "../config/api";
import { useToast } from "../context/useToast";
import Button from "./Button";
import { safeUrl } from "../utils/url";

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
  status: "pending" | "reviewed" | "rejected" | "accepted";
  createdAt: string;
  coverLetter?: string;
  applicant: Applicant | null;
};

type JobInfo = {
  _id: string;
  jobTitle: string;
  companyName: string;
};

const STATUSES: Application["status"][] = [
  "pending",
  "reviewed",
  "accepted",
  "rejected",
];

const statusClass: Record<Application["status"], string> = {
  pending: "border-accent/30 bg-accent-soft text-accent",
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

const JobApplicants = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const [job, setJob] = useState<JobInfo | null>(null);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<Application["status"] | "all">("all");

  const counts = STATUSES.reduce(
    (acc, st) => ({ ...acc, [st]: applications.filter((a) => a.status === st).length }),
    {} as Record<Application["status"], number>
  );
  const visible =
    statusFilter === "all" ? applications : applications.filter((a) => a.status === statusFilter);

  useEffect(() => {
    if (!id) {
      setError("Job not found");
      setLoading(false);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await axios.get(`${API.jobApplicants}/${id}`, {
          withCredentials: true,
        });
        if (cancelled) return;
        setJob(res.data?.job || null);
        setApplications(res.data?.applications || []);
      } catch (err) {
        if (cancelled) return;
        if (axios.isAxiosError(err)) {
          const status = err.response?.status;
          const message =
            (err.response?.data as { message?: string } | undefined)?.message ||
            "Could not load applicants";
          if (status === 403 || status === 404) setError(message);
          else setError(message);
        } else {
          setError("Could not load applicants");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [id]);

  const updateStatus = async (
    applicationId: string,
    status: Application["status"]
  ) => {
    setUpdatingId(applicationId);
    const previous = applications.find((a) => a._id === applicationId)?.status;

    setApplications((prev) =>
      prev.map((a) => (a._id === applicationId ? { ...a, status } : a))
    );

    try {
      await axios.patch(
        `${API.updateApplicationStatus}/${applicationId}/status`,
        { status },
        { withCredentials: true }
      );
      toast.success(`Marked as ${status}`);
    } catch {
      if (previous) {
        setApplications((prev) =>
          prev.map((a) =>
            a._id === applicationId ? { ...a, status: previous } : a
          )
        );
      }
      toast.error("Could not update status");
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="min-h-screen bg-bg">
      <div className="relative overflow-hidden border-b border-border">
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          aria-hidden="true"
          style={{
            background:
              "radial-gradient(ellipse 70% 60% at 90% 0%, rgba(14,124,123,0.12), transparent 55%), radial-gradient(ellipse 50% 40% at 0% 100%, rgba(231,244,243,0.85), transparent 50%)",
          }}
        />
        <div className="relative mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
          <button
            type="button"
            onClick={() => navigate("/employer/updatejobs")}
            className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors hover:text-accent cursor-pointer"
          >
            <FiArrowLeft size={16} />
            Back to jobs
          </button>
          <p className="text-sm font-medium text-accent">Applicants</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            {job?.jobTitle || "Job applicants"}
          </h1>
          <p className="mt-2 text-sm text-muted">
            {job?.companyName
              ? `${job.companyName} · `
              : ""}
            {loading
              ? "Loading…"
              : `${applications.length} application${
                  applications.length === 1 ? "" : "s"
                }`}
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        {loading && (
          <div className="animate-pulse space-y-3">
            <div className="h-24 rounded-xl bg-border/70" />
            <div className="h-24 rounded-xl bg-border/70" />
          </div>
        )}

        {!loading && error && (
          <div className="rounded-2xl border border-border bg-surface px-6 py-10 text-center">
            <p className="font-display text-lg font-semibold text-ink">
              Unable to load applicants
            </p>
            <p className="mt-2 text-sm text-muted">{error}</p>
            <Button
              type="button"
              variant="primary"
              className="mt-6"
              onClick={() => navigate("/employer/updatejobs")}
            >
              Back to jobs
            </Button>
          </div>
        )}

        {!loading && !error && applications.length === 0 && (
          <div className="rounded-2xl border border-border bg-surface px-6 py-12 text-center shadow-sm">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-accent">
              <FiUsers size={22} />
            </div>
            <h2 className="font-display text-xl font-semibold text-ink">
              No applicants yet
            </h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-muted">
              When seekers apply to this role, their profiles will show up here.
            </p>
          </div>
        )}

        {!loading && !error && applications.length > 0 && (
          <div className="mb-4 flex flex-wrap gap-2">
            {(["all", ...STATUSES] as const).map((st) => {
              const on = statusFilter === st;
              const n = st === "all" ? applications.length : counts[st];
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`rounded-full border px-3 py-1 text-xs font-medium capitalize transition-colors cursor-pointer ${
                    on
                      ? "border-accent bg-accent text-white"
                      : "border-border bg-surface text-muted hover:border-accent/50 hover:text-ink"
                  }`}
                >
                  {st} ({n})
                </button>
              );
            })}
          </div>
        )}

        {!loading && !error && applications.length > 0 && visible.length === 0 && (
          <p className="rounded-xl border border-border bg-surface px-4 py-8 text-center text-sm text-muted">
            No {statusFilter} applications.
          </p>
        )}

        {!loading && !error && visible.length > 0 && (
          <ul className="space-y-3">
            {visible.map((app) => {
              const person = app.applicant;
              const expanded = expandedId === app._id;
              const linkedin = safeUrl(person?.linkedinUrl);
              const portfolio = safeUrl(person?.portfolioUrl);
              const skills = (person?.skills || "")
                .split(",")
                .map((x) => x.trim())
                .filter(Boolean);
              return (
                <li
                  key={app._id}
                  className="rounded-xl border border-border bg-surface px-4 py-4 shadow-sm sm:px-5"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <p className="font-display text-base font-semibold text-ink sm:text-lg">
                        {person?.fullname || person?.username || "Applicant"}
                      </p>
                      <p className="mt-0.5 text-sm text-muted">
                        @{person?.username || "unknown"}
                        {person?.jobTitle ? ` · ${person.jobTitle}` : ""}
                      </p>
                      <p className="mt-2 text-xs text-muted">
                        Applied {formatDate(app.createdAt)}
                      </p>
                      {app.coverLetter && !expanded && (
                        <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-ink/80 sm:text-sm">
                          {app.coverLetter}
                        </p>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpandedId(expanded ? null : app._id)}
                        aria-expanded={expanded}
                        className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-accent hover:text-accent-hover cursor-pointer"
                      >
                        {expanded ? "Hide profile" : "View full profile"}
                        <FiChevronDown
                          size={14}
                          className={`transition-transform ${expanded ? "rotate-180" : ""}`}
                        />
                      </button>
                    </div>

                    <div className="flex shrink-0 flex-col gap-2 sm:items-end">
                      <span
                        className={`inline-flex w-fit rounded-md border px-2.5 py-1 text-[0.6875rem] font-semibold capitalize ${
                          statusClass[app.status]
                        }`}
                      >
                        {app.status}
                      </span>
                      <label className="text-[0.625rem] font-medium uppercase tracking-wide text-muted">
                        Update status
                        <select
                          value={app.status}
                          disabled={updatingId === app._id}
                          onChange={(e) =>
                            updateStatus(
                              app._id,
                              e.target.value as Application["status"]
                            )
                          }
                          className="mt-1 block w-full min-w-36 rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs text-ink outline-none focus:border-accent disabled:opacity-60"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {s}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </div>

                  {expanded && person && (
                    <div className="mt-4 grid gap-4 border-t border-border pt-4 text-sm sm:grid-cols-2">
                      <div className="space-y-2 text-muted">
                        {person.email && (
                          <a href={`mailto:${person.email}`} className="flex items-center gap-2 hover:text-accent">
                            <FiMail size={14} /> {person.email}
                          </a>
                        )}
                        {person.phone && (
                          <a href={`tel:${person.phone}`} className="flex items-center gap-2 hover:text-accent">
                            <FiPhone size={14} /> {person.phone}
                          </a>
                        )}
                        {person.location && (
                          <p className="flex items-center gap-2">
                            <FiMapPin size={14} /> {person.location}
                          </p>
                        )}
                        {linkedin && (
                          <a
                            href={linkedin}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 hover:text-accent"
                          >
                            <FiLinkedin size={14} /> LinkedIn
                          </a>
                        )}
                        {portfolio && (
                          <a
                            href={portfolio}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-2 hover:text-accent"
                          >
                            <FiGlobe size={14} /> Portfolio
                          </a>
                        )}
                      </div>

                      <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
                        {[
                          ["Domain", person.domain],
                          ["Experience", person.experienceYears],
                          ["Education", person.education],
                          ["Availability", person.availability],
                          ["Work preference", person.workPreference],
                        ]
                          .filter(([, v]) => v)
                          .map(([k, v]) => (
                            <div key={k}>
                              <dt className="text-muted">{k}</dt>
                              <dd className="font-medium text-ink">{v}</dd>
                            </div>
                          ))}
                      </dl>

                      {skills.length > 0 && (
                        <div className="sm:col-span-2 flex flex-wrap gap-1.5">
                          {skills.map((sk) => (
                            <span key={sk} className="rounded-md bg-bg px-2 py-1 text-xs text-muted">
                              {sk}
                            </span>
                          ))}
                        </div>
                      )}

                      {person.bio && (
                        <div className="sm:col-span-2">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted">About</p>
                          <p className="mt-1 whitespace-pre-wrap text-ink/80">{person.bio}</p>
                        </div>
                      )}

                      {app.coverLetter && (
                        <div className="sm:col-span-2">
                          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Cover letter</p>
                          <p className="mt-1 whitespace-pre-wrap text-ink/80">{app.coverLetter}</p>
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default JobApplicants;
