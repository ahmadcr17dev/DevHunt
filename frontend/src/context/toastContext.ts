import { createContext } from "react";

export type ToastType = "success" | "error" | "warning" | "info";

export type ToastContextType = {
  success: (message: string) => void;
  error: (message: string) => void;
  warning: (message: string) => void;
  info: (message: string) => void;
};

export const ToastContext = createContext<ToastContextType | null>(null);

export const TOAST_DURATION_MS = 2500;
