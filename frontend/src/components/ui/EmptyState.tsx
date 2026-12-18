import type { ReactNode } from "react";
import type { IconType } from "react-icons";

type Props = {
    icon: IconType;
    title: string;
    description?: ReactNode;
    /** Usually one primary link or button */
    action?: ReactNode;
    tone?: "neutral" | "error";
};

/** Empty and error states: say what happened, why, and what to do next. */
const EmptyState = ({ icon: Icon, title, description, action, tone = "neutral" }: Props) => (
    <div
        className="rounded-2xl border border-dashed border-border bg-surface px-6 py-14 text-center"
        role={tone === "error" ? "alert" : undefined}
    >
        <div
            className={`mx-auto mb-4 flex size-12 items-center justify-center rounded-2xl ${
                tone === "error" ? "bg-danger-soft text-danger" : "bg-accent-soft text-accent"
            }`}
        >
            <Icon size={22} aria-hidden="true" />
        </div>
        <h2 className="font-display text-xl font-semibold text-ink">{title}</h2>
        {description && <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-muted">{description}</p>}
        {action && <div className="mt-6 flex justify-center">{action}</div>}
    </div>
);

export default EmptyState;
