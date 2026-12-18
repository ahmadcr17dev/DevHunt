import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { FiX } from "react-icons/fi";

type Props = {
    open: boolean;
    onClose: () => void;
    title: ReactNode;
    description?: ReactNode;
    children?: ReactNode;
    /** Buttons row at the bottom */
    footer?: ReactNode;
    /** alertdialog for confirmations that interrupt the user */
    role?: "dialog" | "alertdialog";
    /** While busy, Escape / backdrop / close button do nothing */
    busy?: boolean;
    size?: "sm" | "md";
    hideClose?: boolean;
};

const FOCUSABLE =
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Accessible modal: rendered in a portal, traps Tab inside, closes on Escape and
 * backdrop click, locks page scroll, and returns focus to where it came from.
 * On phones it slides up from the bottom, where thumbs can reach the buttons.
 */
const Modal = ({
    open,
    onClose,
    title,
    description,
    children,
    footer,
    role = "dialog",
    busy = false,
    size = "sm",
    hideClose = false,
}: Props) => {
    const panelRef = useRef<HTMLDivElement>(null);
    const titleId = useId();
    const descId = useId();
    // Latest callbacks for the keydown listener, without re-running the open/close effect
    const closeRef = useRef(onClose);
    const busyRef = useRef(busy);
    useEffect(() => {
        closeRef.current = onClose;
        busyRef.current = busy;
    });

    useEffect(() => {
        if (!open) return;
        const previouslyFocused = document.activeElement as HTMLElement | null;
        const { overflow } = document.body.style;
        document.body.style.overflow = "hidden";

        // Focus the first field, or the panel itself so screen readers announce the title
        const panel = panelRef.current;
        const first = panel?.querySelector<HTMLElement>("textarea, input, select") ?? panel;
        first?.focus();

        const onKey = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !busyRef.current) {
                e.stopPropagation();
                closeRef.current();
                return;
            }
            if (e.key !== "Tab" || !panel) return;
            const items = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
            if (items.length === 0) return;
            const firstItem = items[0];
            const lastItem = items[items.length - 1];
            if (e.shiftKey && (document.activeElement === firstItem || document.activeElement === panel)) {
                e.preventDefault();
                lastItem.focus();
            } else if (!e.shiftKey && document.activeElement === lastItem) {
                e.preventDefault();
                firstItem.focus();
            }
        };
        document.addEventListener("keydown", onKey);

        return () => {
            document.removeEventListener("keydown", onKey);
            document.body.style.overflow = overflow;
            previouslyFocused?.focus?.();
        };
    }, [open]);

    if (!open) return null;

    return createPortal(
        <div className="fixed inset-0 z-80 flex items-end justify-center sm:items-center sm:p-4">
            <div
                className="overlay-in absolute inset-0 bg-ink/50 backdrop-blur-[2px]"
                onClick={() => !busy && onClose()}
                aria-hidden="true"
            />
            <div
                ref={panelRef}
                role={role}
                aria-modal="true"
                aria-labelledby={titleId}
                aria-describedby={description ? descId : undefined}
                tabIndex={-1}
                className={`modal-panel relative flex max-h-[92dvh] w-full flex-col overflow-hidden rounded-t-2xl border border-border bg-surface shadow-overlay outline-none sm:rounded-2xl ${
                    size === "sm" ? "sm:max-w-md" : "sm:max-w-xl"
                }`}
            >
                <div className="flex items-start justify-between gap-4 px-5 pt-5 sm:px-6 sm:pt-6">
                    <div className="min-w-0">
                        <h2 id={titleId} className="font-display text-xl font-semibold text-ink">
                            {title}
                        </h2>
                        {description && (
                            <div id={descId} className="mt-1.5 text-sm leading-relaxed text-muted">
                                {description}
                            </div>
                        )}
                    </div>
                    {!hideClose && (
                        <button
                            type="button"
                            onClick={onClose}
                            disabled={busy}
                            aria-label="Close"
                            className="-mr-1.5 -mt-1 inline-flex size-9 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-bg hover:text-ink disabled:opacity-50 cursor-pointer"
                        >
                            <FiX size={18} />
                        </button>
                    )}
                </div>

                {children && <div className="overflow-y-auto px-5 pt-4 sm:px-6">{children}</div>}

                {footer && (
                    <div className="mt-6 flex flex-col-reverse gap-2 border-t border-border bg-bg/60 px-5 py-4 sm:flex-row sm:justify-end sm:px-6">
                        {footer}
                    </div>
                )}
                {!footer && <div className="pb-5 sm:pb-6" />}
            </div>
        </div>,
        document.body
    );
};

export default Modal;
