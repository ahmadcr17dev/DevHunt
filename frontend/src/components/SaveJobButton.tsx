import { FaBookmark, FaRegBookmark } from "react-icons/fa";
import { useSavedJobs } from "../hooks/useSavedJobs";

type Props = {
    jobId: string;
    /** "icon" for cards, "button" for the job detail header */
    variant?: "icon" | "button";
};

const SaveJobButton = ({ jobId, variant = "icon" }: Props) => {
    const { canSave, isSaved, toggleSave, pendingId } = useSavedJobs();
    if (!canSave) return null; // employers don't bookmark jobs

    const saved = isSaved(jobId);
    const busy = pendingId === jobId;
    const Icon = saved ? FaBookmark : FaRegBookmark;
    const label = saved ? "Remove from saved jobs" : "Save job";

    const onClick = (e: React.MouseEvent) => {
        e.stopPropagation();
        void toggleSave(jobId);
    };

    if (variant === "button") {
        return (
            <button
                type="button"
                onClick={onClick}
                disabled={busy}
                aria-pressed={saved}
                className={`inline-flex h-11 items-center justify-center gap-2 rounded-lg border px-4 text-sm font-semibold transition-colors cursor-pointer disabled:cursor-wait disabled:opacity-60 ${
                    saved
                        ? "border-accent/40 bg-accent-soft text-accent"
                        : "border-border bg-surface text-ink hover:border-ink/25 hover:bg-bg"
                }`}
            >
                <Icon size={14} aria-hidden="true" />
                {saved ? "Saved" : "Save job"}
            </button>
        );
    }

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={busy}
            aria-pressed={saved}
            aria-label={label}
            title={label}
            className={`inline-flex size-9 items-center justify-center rounded-lg border transition-colors cursor-pointer disabled:cursor-wait disabled:opacity-60 ${
                saved
                    ? "border-accent/40 bg-accent-soft text-accent"
                    : "border-border bg-surface text-muted hover:border-accent hover:text-accent"
            }`}
        >
            <Icon size={14} aria-hidden="true" />
        </button>
    );
};

export default SaveJobButton;
