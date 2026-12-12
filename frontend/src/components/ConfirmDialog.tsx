import { useEffect } from "react";
import Button from "./Button";

type Props = {
    open: boolean;
    title: string;
    message: React.ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    /** Shows a spinner on the confirm button and blocks closing */
    busy?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
};

/** Accessible replacement for window.confirm, styled with the app tokens. */
const ConfirmDialog = ({
    open,
    title,
    message,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    busy = false,
    onConfirm,
    onCancel,
}: Props) => {
    useEffect(() => {
        if (!open) return;
        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !busy) onCancel();
        };
        document.addEventListener("keydown", onKey);
        return () => document.removeEventListener("keydown", onKey);
    }, [open, busy, onCancel]);

    if (!open) return null;

    return (
        <div
            className="fixed inset-0 z-80 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm"
            onClick={() => !busy && onCancel()}
        >
            <div
                role="alertdialog"
                aria-modal="true"
                aria-labelledby="confirm-title"
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-lg"
            >
                <h2 id="confirm-title" className="font-display text-xl font-semibold text-ink">
                    {title}
                </h2>
                <div className="mt-2 text-sm text-muted">{message}</div>
                <div className="mt-6 flex gap-3">
                    <Button
                        type="button"
                        variant="primary"
                        className="flex-1"
                        onClick={onConfirm}
                        loading={busy}
                        loadingText="Working…"
                    >
                        {confirmLabel}
                    </Button>
                    <Button type="button" variant="secondary" className="flex-1" onClick={onCancel} disabled={busy}>
                        {cancelLabel}
                    </Button>
                </div>
            </div>
        </div>
    );
};

export default ConfirmDialog;
