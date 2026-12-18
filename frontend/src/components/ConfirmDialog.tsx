import Button from "./Button";
import Modal from "./ui/Modal";

type Props = {
    open: boolean;
    title: string;
    message: React.ReactNode;
    confirmLabel?: string;
    cancelLabel?: string;
    /** "danger" for anything that deletes or can't be undone */
    tone?: "default" | "danger";
    /** Shows a spinner on the confirm button and blocks closing */
    busy?: boolean;
    onConfirm: () => void;
    onCancel: () => void;
};

/** Accessible replacement for window.confirm, built on the shared Modal. */
const ConfirmDialog = ({
    open,
    title,
    message,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    tone = "default",
    busy = false,
    onConfirm,
    onCancel,
}: Props) => (
    <Modal
        open={open}
        onClose={onCancel}
        role="alertdialog"
        title={title}
        description={message}
        busy={busy}
        hideClose
        footer={
            <>
                <Button type="button" variant="secondary" onClick={onCancel} disabled={busy}>
                    {cancelLabel}
                </Button>
                <Button
                    type="button"
                    variant={tone === "danger" ? "danger" : "primary"}
                    onClick={onConfirm}
                    loading={busy}
                    loadingText="Working…"
                >
                    {confirmLabel}
                </Button>
            </>
        }
    />
);

export default ConfirmDialog;
