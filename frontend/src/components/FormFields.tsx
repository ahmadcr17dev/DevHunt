import {
  useId,
  useState,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import type { IconType } from "react-icons";

type FormFieldVariant = "auth" | "default";

type SharedProps = {
  label?: string;
  name: string;
  icon?: IconType;
  labelRight?: ReactNode;
  error?: string;
  hint?: string;
  variant?: FormFieldVariant;
  containerClassName?: string;
  className?: string;
};

type InputFieldProps = SharedProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, "name" | "size"> & {
    as?: "input";
    showPasswordToggle?: boolean;
  };

type TextareaFieldProps = SharedProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "name"> & {
    as: "textarea";
  };

type SelectOption = { value: string; label: string };

type SelectFieldProps = SharedProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, "name"> & {
    as: "select";
    options: SelectOption[];
  };

export type FormFieldProps = InputFieldProps | TextareaFieldProps | SelectFieldProps;

const variantStyles: Record<
  FormFieldVariant,
  {
    wrap: string;
    label: string;
    control: string;
    controlWithIcon: string;
    controlWithToggle: string;
    icon: string;
    toggle: string;
  }
> = {
  auth: {
    wrap: "flex flex-col gap-1",
    label: "block text-[0.6875rem] font-medium tracking-wide text-muted sm:text-xs",
    control:
      "auth-field w-full rounded-none border-0 border-b border-border/70 bg-transparent py-2.5 text-xs text-ink outline-none transition-colors duration-200 placeholder:text-muted/50 hover:border-accent/50 focus:border-accent focus:ring-0 sm:py-3 sm:text-[0.8125rem]",
    controlWithIcon: "pl-7 sm:pl-8",
    controlWithToggle: "pr-8",
    icon: "pointer-events-none absolute top-1/2 left-0 -translate-y-1/2 text-muted",
    toggle:
      "absolute top-1/2 right-0 -translate-y-1/2 cursor-pointer p-1 text-muted transition-colors hover:text-accent",
  },
  // Boxed fields for in-app forms (settings), matching the search and filter inputs
  default: {
    wrap: "flex flex-col gap-1.5",
    label: "block text-sm font-semibold text-ink",
    control:
      "w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition-colors duration-200 placeholder:text-muted/70 hover:border-ink/20 focus:border-accent",
    controlWithIcon: "pl-10",
    controlWithToggle: "pr-11",
    icon: "pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted",
    toggle:
      "absolute right-1.5 top-1/2 inline-flex size-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-bg hover:text-ink",
  },
};

const FormField = (props: FormFieldProps) => {
  const {
    label,
    name,
    icon: Icon,
    labelRight,
    error,
    hint,
    variant = "auth",
    containerClassName = "",
    className = "",
    as = "input",
  } = props;

  const generatedId = useId();
  const fieldId = props.id || `${name}-${generatedId}`;
  const styles = variantStyles[variant];
  const [showPassword, setShowPassword] = useState(false);

  const isPasswordInput =
    as === "input" &&
    "type" in props &&
    props.type === "password" &&
    (props.showPasswordToggle ?? true);

  const controlClass = [
    styles.control,
    Icon ? styles.controlWithIcon : "",
    isPasswordInput ? styles.controlWithToggle : "",
    error ? "border-danger focus:border-danger" : "",
    className,
  ]
    .filter(Boolean)
    .join(" ");

  const renderControl = () => {
    if (as === "textarea") {
      const { as: _as, label: _l, icon: _i, labelRight: _lr, error: _e, hint: _h, variant: _v, containerClassName: _c, showPasswordToggle: _s, ...rest } =
        props as TextareaFieldProps & { showPasswordToggle?: boolean };
      return (
        <textarea
          {...rest}
          id={fieldId}
          name={name}
          className={controlClass}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
        />
      );
    }

    if (as === "select") {
      const { as: _as, label: _l, icon: _i, labelRight: _lr, error: _e, hint: _h, variant: _v, containerClassName: _c, options, ...rest } =
        props as SelectFieldProps;
      return (
        <select
          {...rest}
          id={fieldId}
          name={name}
          className={controlClass}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      );
    }

    const {
      as: _as,
      label: _l,
      icon: _i,
      labelRight: _lr,
      error: _e,
      hint: _h,
      variant: _v,
      containerClassName: _c,
      showPasswordToggle: _s,
      type = "text",
      ...rest
    } = props as InputFieldProps;

    return (
      <input
        {...rest}
        id={fieldId}
        name={name}
        type={isPasswordInput ? (showPassword ? "text" : "password") : type}
        className={controlClass}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${fieldId}-error` : hint ? `${fieldId}-hint` : undefined}
      />
    );
  };

  return (
    <div className={[styles.wrap, containerClassName].filter(Boolean).join(" ")}>
      {(label || labelRight) && (
        <div className="flex items-center justify-between gap-3">
          {label ? (
            <label className={styles.label} htmlFor={fieldId}>
              {label}
            </label>
          ) : (
            <span />
          )}
          {labelRight}
        </div>
      )}

      <div className="relative">
        {Icon && <Icon className={styles.icon} size={14} aria-hidden="true" />}
        {renderControl()}
        {isPasswordInput && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className={styles.toggle}
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <FiEyeOff size={15} aria-hidden="true" /> : <FiEye size={15} aria-hidden="true" />}
          </button>
        )}
      </div>

      {hint && !error && (
        <p
          id={`${fieldId}-hint`}
          className={variant === "default" ? "text-xs text-muted" : "text-[0.625rem] text-muted sm:text-[0.6875rem]"}
        >
          {hint}
        </p>
      )}

      {error && (
        <p
          id={`${fieldId}-error`}
          role="alert"
          className={
            variant === "default"
              ? "text-xs font-medium text-danger"
              : "text-[0.625rem] font-medium text-danger sm:text-[0.6875rem]"
          }
        >
          {error}
        </p>
      )}
    </div>
  );
};

export default FormField;
export { FormField };
