import { useCallback, useMemo, useState, type ReactNode } from "react";
import { FiAlertTriangle, FiCheck, FiInfo, FiX } from "react-icons/fi";
import {
  ToastContext,
  TOAST_DURATION_MS,
  type ToastContextType,
  type ToastType,
} from "./toastContext";

type ToastItem = {
  id: string;
  type: ToastType;
  message: string;
};

const toastStyles: Record<
  ToastType,
  { wrap: string; icon: string; bar: string; Icon: typeof FiCheck }
> = {
  success: {
    wrap: "border-success/25 bg-surface text-ink",
    icon: "bg-success/15 text-success",
    bar: "bg-success",
    Icon: FiCheck,
  },
  error: {
    wrap: "border-warning/30 bg-surface text-ink",
    icon: "bg-warning/15 text-warning",
    bar: "bg-warning",
    Icon: FiX,
  },
  warning: {
    wrap: "border-amber-400/35 bg-surface text-ink",
    icon: "bg-amber-400/15 text-amber-600",
    bar: "bg-amber-500",
    Icon: FiAlertTriangle,
  },
  info: {
    wrap: "border-accent/25 bg-surface text-ink",
    icon: "bg-accent-soft text-accent",
    bar: "bg-accent",
    Icon: FiInfo,
  },
};

export const ToastProvider = ({ children }: { children: ReactNode }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  const pushToast = useCallback(
    (type: ToastType, message: string) => {
      const trimmed = message?.trim();
      if (!trimmed) return;

      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-4), { id, type, message: trimmed }]);

      window.setTimeout(() => removeToast(id), TOAST_DURATION_MS);
    },
    [removeToast]
  );

  const api = useMemo<ToastContextType>(
    () => ({
      success: (message) => pushToast("success", message),
      error: (message) => pushToast("error", message),
      warning: (message) => pushToast("warning", message),
      info: (message) => pushToast("info", message),
    }),
    [pushToast]
  );

  return (
    <ToastContext.Provider value={api}>
      {children}

      <div
        className="pointer-events-none fixed top-4 right-4 z-[100] flex w-[min(22rem,calc(100vw-2rem))] flex-col items-end gap-2"
        aria-live="polite"
        aria-relevant="additions"
      >
        {toasts.map((toast) => {
          const style = toastStyles[toast.type];
          const Icon = style.Icon;

          return (
            <div
              key={toast.id}
              className={`toast-enter pointer-events-auto relative w-full overflow-hidden border shadow-lg ${style.wrap}`}
              role="status"
            >
              <div className="flex items-start gap-3 px-3.5 py-3">
                <span
                  className={`mt-0.5 inline-flex size-6 shrink-0 items-center justify-center ${style.icon}`}
                >
                  <Icon size={13} strokeWidth={2.5} />
                </span>

                <p className="flex-1 pt-0.5 text-xs leading-relaxed font-medium sm:text-[0.8125rem]">
                  {toast.message}
                </p>

                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  className="shrink-0 cursor-pointer p-0.5 text-muted transition-colors hover:text-ink"
                  aria-label="Dismiss notification"
                >
                  <FiX size={14} />
                </button>
              </div>

              <div className="h-0.5 w-full bg-border/40">
                <div
                  className={`toast-progress-bar h-full origin-left ${style.bar}`}
                  style={{ animationDuration: `${TOAST_DURATION_MS}ms` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};
