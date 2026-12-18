export type ApplicationStatus = "pending" | "reviewed" | "accepted" | "rejected";

export const APPLICATION_STATUSES: ApplicationStatus[] = ["pending", "reviewed", "accepted", "rejected"];

/**
 * One meaning per colour, everywhere: neutral = waiting, blue = in progress,
 * green = good outcome, red = closed out. Job seekers see the gentler
 * "Not selected" instead of "Rejected".
 */
export const APPLICATION_STATUS_META: Record<
    ApplicationStatus,
    { label: string; seekerLabel: string; badge: string; dot: string }
> = {
    pending: {
        label: "Pending",
        seekerLabel: "Pending",
        badge: "border-slate-200 bg-slate-50 text-slate-700",
        dot: "bg-slate-400",
    },
    reviewed: {
        label: "Reviewed",
        seekerLabel: "In review",
        badge: "border-sky-200 bg-sky-50 text-sky-800",
        dot: "bg-sky-500",
    },
    accepted: {
        label: "Accepted",
        seekerLabel: "Accepted",
        badge: "border-emerald-200 bg-emerald-50 text-emerald-800",
        dot: "bg-emerald-500",
    },
    rejected: {
        label: "Rejected",
        seekerLabel: "Not selected",
        badge: "border-rose-200 bg-rose-50 text-rose-800",
        dot: "bg-rose-500",
    },
};

export type JobState = "open" | "closed" | "expired";

export const JOB_STATE_META: Record<JobState, { label: string; badge: string; dot: string }> = {
    open: { label: "Open", badge: "border-emerald-200 bg-emerald-50 text-emerald-800", dot: "bg-emerald-500" },
    closed: { label: "Closed", badge: "border-slate-200 bg-slate-50 text-slate-700", dot: "bg-slate-400" },
    expired: { label: "Expired", badge: "border-amber-200 bg-amber-50 text-amber-800", dot: "bg-amber-500" },
};

export const jobState = (job: { status: "active" | "closed"; expireAt: string }): JobState => {
    if (job.status === "closed") return "closed";
    return new Date(job.expireAt).getTime() < Date.now() ? "expired" : "open";
};
