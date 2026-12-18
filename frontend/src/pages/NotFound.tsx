import { NavLink } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

const NotFound = () => {
    const { user } = useAuth();
    const isEmployer = user?.role === "employer";

    return (
        <>
            <Navbar />
            <main className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-bg px-4 pt-16">
                <div className="page-wash pointer-events-none absolute inset-0" aria-hidden="true" />
                <div className="relative w-full max-w-md text-center">
                    <p className="font-display text-8xl font-semibold tracking-tight text-accent/90" aria-hidden="true">
                        404
                    </p>
                    <h1 className="mt-4 font-display text-2xl font-semibold text-ink sm:text-3xl">Page not found</h1>
                    <p className="mt-2 text-sm leading-relaxed text-muted">
                        The link may be broken, or the page may have moved. Let&apos;s get you back on track.
                    </p>
                    <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                        <NavLink
                            to={isEmployer ? "/employer" : "/jobspage"}
                            className="rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white shadow-card transition-colors hover:bg-accent-hover"
                        >
                            {isEmployer ? "Go to dashboard" : "Browse jobs"}
                        </NavLink>
                        <NavLink
                            to="/"
                            className="rounded-xl border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-bg"
                        >
                            Back to home
                        </NavLink>
                    </div>
                </div>
            </main>
        </>
    );
};

export default NotFound;
