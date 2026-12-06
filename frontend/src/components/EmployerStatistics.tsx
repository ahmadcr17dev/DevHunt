import { useEffect, useState } from "react";
import axios from "axios";
import { API } from "../config/api";
import { useToast } from "../context/useToast";

type Job = {
  _id: string;
  status: "active" | "closed";
};

type Stats = {
  totalJobs: number;
  activeJobs: number;
  closedJobs: number;
  totalApplicants: number;
};

const EmployerStatistics = () => {
  const toast = useToast();
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      try {
        const jobsRes = await axios.get(API.getMyJobs, {
          withCredentials: true,
        });
        if (cancelled) return;

        const jobs = (jobsRes.data?.jobs || []) as Job[];
        const totalJobs = jobs.length;
        const activeJobs = jobs.filter((j) => j.status === "active").length;
        const closedJobs = jobs.filter((j) => j.status === "closed").length;

        const applicantCounts = await Promise.all(
          jobs.map(async (job) => {
            try {
              const res = await axios.get(`${API.jobApplicants}/${job._id}`, {
                withCredentials: true,
              });
              return Array.isArray(res.data?.applications)
                ? res.data.applications.length
                : 0;
            } catch {
              return 0;
            }
          })
        );

        if (cancelled) return;

        setStats({
          totalJobs,
          activeJobs,
          closedJobs,
          totalApplicants: applicantCounts.reduce((sum, n) => sum + n, 0),
        });
      } catch {
        if (!cancelled) {
          setStats(null);
          toast.error("Could not load statistics");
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

  const cards = [
    { label: "Total jobs", value: stats?.totalJobs },
    { label: "Active jobs", value: stats?.activeJobs },
    { label: "Closed jobs", value: stats?.closedJobs },
    { label: "Total applicants", value: stats?.totalApplicants },
  ];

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
        <div className="relative mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
          <p className="text-sm font-medium text-accent">Employer</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Statistics
          </h1>
          <p className="mt-2 text-sm text-muted">
            A quick count of your listings and applicants.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        {loading && (
          <div className="grid animate-pulse grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-24 rounded-xl bg-border/70" />
            ))}
          </div>
        )}

        {!loading && stats && (
          <section className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {cards.map((card) => (
              <div
                key={card.label}
                className="border border-border bg-surface px-4 py-5 text-center shadow-sm"
              >
                <p className="font-display text-3xl font-semibold tabular-nums text-ink">
                  {card.value ?? 0}
                </p>
                <p className="mt-2 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-[#0E7C7B]">
                  {card.label}
                </p>
              </div>
            ))}
          </section>
        )}

        {!loading && !stats && (
          <p className="text-sm text-muted">No statistics available.</p>
        )}
      </div>
    </div>
  );
};

export default EmployerStatistics;
