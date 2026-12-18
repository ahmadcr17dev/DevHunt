type Props = {
    label: string;
    /** Tailwind classes for border, background and text, from constants/status.ts */
    badge: string;
    /** Tailwind background class for the leading dot */
    dot: string;
    size?: "sm" | "md";
};

/** A status pill. The dot plus the text label carry the meaning, so it never relies on colour alone. */
const StatusBadge = ({ label, badge, dot, size = "sm" }: Props) => (
    <span
        className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full border font-semibold ${badge} ${
            size === "sm" ? "px-2.5 py-0.5 text-xs" : "px-3 py-1 text-sm"
        }`}
    >
        <span className={`size-1.5 rounded-full ${dot}`} aria-hidden="true" />
        {label}
    </span>
);

export default StatusBadge;
