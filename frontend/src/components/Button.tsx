import type { ButtonHTMLAttributes, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "soft" | "auth" | "ghost";
type ButtonSize = "sm" | "md" | "lg";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  loadingText?: string;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
};

const baseClass =
  "inline-flex items-center justify-center gap-2 rounded-none font-semibold transition-all duration-200 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent/25 focus-visible:ring-offset-1";

const variantClass: Record<ButtonVariant, string> = {
  primary: "bg-accent text-white hover:bg-accent-hover",
  secondary:
    "border border-border bg-surface text-muted hover:border-ink/30 hover:text-ink",
  soft: "bg-accent-soft text-accent hover:bg-accent hover:text-white",
  auth: "auth-submit relative overflow-hidden bg-accent text-white hover:bg-accent-hover",
  ghost: "bg-transparent text-muted hover:bg-accent-soft hover:text-accent",
};

const sizeClass: Record<ButtonSize, string> = {
  sm: "px-3 py-1.5 text-[0.6875rem] sm:text-xs",
  md: "px-4 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-[0.8125rem]",
  lg: "px-5 py-2.5 text-xs sm:px-6 sm:py-3 sm:text-sm",
};

const authSizeClass: Record<ButtonSize, string> = {
  sm: "px-3 py-2 text-[0.6875rem] sm:text-xs",
  md: "px-4 py-2.5 text-xs sm:py-3 sm:text-[0.8125rem]",
  lg: "px-4 py-3 text-xs sm:px-5 sm:py-3.5 sm:text-sm",
};

const Button = ({
  variant = "primary",
  size = "md",
  fullWidth = false,
  loading = false,
  loadingText,
  leftIcon,
  rightIcon,
  className = "",
  disabled,
  children,
  type = "button",
  ...rest
}: ButtonProps) => {
  const classes = [
    baseClass,
    variantClass[variant],
    variant === "auth" ? authSizeClass[size] : sizeClass[size],
    fullWidth || variant === "auth" ? "w-full" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const content = loading && loadingText ? loadingText : children;

  return (
    <button
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {variant === "auth" ? (
        <span className="relative z-10 inline-flex items-center justify-center gap-2">
          {!loading && leftIcon}
          {content}
          {!loading && rightIcon}
        </span>
      ) : (
        <>
          {!loading && leftIcon}
          {content}
          {!loading && rightIcon}
        </>
      )}
    </button>
  );
};

export default Button;
export { Button };
