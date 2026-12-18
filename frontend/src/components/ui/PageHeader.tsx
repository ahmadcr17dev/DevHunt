import type { ReactNode } from "react";
import { NavLink } from "react-router-dom";
import { FiArrowLeft } from "react-icons/fi";

type Props = {
    /** Small label above the title, e.g. the area of the app */
    eyebrow?: string;
    title: ReactNode;
    description?: ReactNode;
    /** Buttons on the right (stack under the title on small screens) */
    actions?: ReactNode;
    back?: { to: string; label: string };
    /** Width of the content column, matching the page body below */
    width?: "3xl" | "4xl" | "5xl" | "6xl";
    /** Extra top padding for pages under the fixed public navbar */
    underNavbar?: boolean;
    children?: ReactNode;
};

const WIDTH = { "3xl": "max-w-3xl", "4xl": "max-w-4xl", "5xl": "max-w-5xl", "6xl": "max-w-6xl" } as const;

/** The one page header used across the app, so every screen opens the same way. */
const PageHeader = ({
    eyebrow,
    title,
    description,
    actions,
    back,
    width = "6xl",
    underNavbar = false,
    children,
}: Props) => (
    <header className={`relative overflow-hidden border-b border-border bg-surface ${underNavbar ? "pt-16" : ""}`}>
        <div className="page-wash pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className={`relative mx-auto ${WIDTH[width]} px-4 py-8 sm:px-6 sm:py-10 lg:px-8`}>
            {back && (
                <NavLink
                    to={back.to}
                    className="mb-5 inline-flex items-center gap-1.5 rounded-md text-sm font-medium text-muted transition-colors hover:text-accent"
                >
                    <FiArrowLeft size={15} aria-hidden="true" />
                    {back.label}
                </NavLink>
            )}
            <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
                <div className="min-w-0">
                    {eyebrow && (
                        <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">{eyebrow}</p>
                    )}
                    <h1 className="mt-1.5 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                        {title}
                    </h1>
                    {description && <div className="mt-2 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">{description}</div>}
                </div>
                {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
            </div>
            {children}
        </div>
    </header>
);

export default PageHeader;
