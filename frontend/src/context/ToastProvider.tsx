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
  {
    wrap: string;
    iconWrap: string;
    text: string;
    close: string;
    track: string;
    bar: string;
    Icon: typeof FiCheck;
  }
> = {
  success: {
    wrap: "border border-emerald-200/80 bg-emerald-100 shadow-[0_10px_30px_rgba(16,185,129,0.22)]",
    iconWrap: "bg-emerald-500 text-white",
    text: "text-emerald-950",
    close: "text-emerald-800/70 hover:text-emerald-950",
    track: "bg-emerald-200/80",
    bar: "bg-emerald-600",
    Icon: FiCheck,
  },
  error: {
    wrap: "border border-red-200/80 bg-red-100 shadow-[0_10px_30px_rgba(239,68,68,0.22)]",
    iconWrap: "bg-red-500 text-white",
    text: "text-red-950",
    close: "text-red-800/70 hover:text-red-950",
    track: "bg-red-200/80",
    bar: "bg-red-600",
    Icon: FiX,
  },
  warning: {
    wrap: "border border-amber-200/80 bg-amber-100 shadow-[0_10px_30px_rgba(245,158,11,0.22)]",
    iconWrap: "bg-amber-500 text-white",
    text: "text-amber-950",
    close: "text-amber-800/70 hover:text-amber-950",
    track: "bg-amber-200/80",
    bar: "bg-amber-600",
    Icon: FiAlertTriangle,
  },
  info: {
    wrap: "border border-sky-200/80 bg-sky-100 shadow-[0_10px_30px_rgba(14,165,233,0.22)]",
    iconWrap: "bg-sky-500 text-white",
    text: "text-sky-950",
    close: "text-sky-800/70 hover:text-sky-950",
    track: "bg-sky-200/80",
    bar: "bg-sky-600",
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
        className="pointer-events-none fixed top-4 right-4 z-100 flex w-[min(22rem,calc(100vw-2rem))] flex-col items-end gap-2.5"
        aria-live="polite"
        aria-relevant="additions"
      >
        {toasts.map((toast) => {
          const style = toastStyles[toast.type];
          const Icon = style.Icon;

          return (
            <div
              key={toast.id}
              className={`toast-enter pointer-events-auto relative w-full overflow-hidden rounded-xl ${style.wrap}`}
              role={toast.type === "error" ? "alert" : "status"}
            >
              <div className="flex items-start gap-3 px-3.5 py-3.5">
                <span
                  className={`mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-lg shadow-sm ${style.iconWrap}`}
                >
                  <Icon size={14} strokeWidth={2.6} />
                </span>

                <p
                  className={`flex-1 pt-0.5 text-xs leading-relaxed font-semibold sm:text-[0.8125rem] ${style.text}`}
                >
                  {toast.message}
                </p>

                <button
                  type="button"
                  onClick={() => removeToast(toast.id)}
                  className={`-m-1 inline-flex size-7 shrink-0 cursor-pointer items-center justify-center rounded-md transition-colors ${style.close}`}
                  aria-label="Dismiss notification"
                >
                  <FiX size={14} />
                </button>
              </div>

              <div className={`h-1 w-full ${style.track}`}>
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
