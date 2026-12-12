import { NavLink } from "react-router-dom";
import Navbar from "../components/Navbar";
import { useAuth } from "../context/AuthContext";

const NotFound = () => {
    const { user } = useAuth();
    const home = user?.role === "employer" ? "/employer" : "/jobspage";

    return (
        <>
            <Navbar />
            <div className="flex min-h-screen items-center justify-center bg-bg px-4 pt-20">
                <div className="w-full max-w-md text-center">
                    <p className="font-display text-7xl font-bold text-accent">404</p>
                    <h1 className="mt-4 font-display text-2xl font-semibold text-ink">Page Not Found</h1>
                    <p className="mt-2 text-sm text-muted">
                        The page you&apos;re looking for doesn&apos;t exist or has moved.
                    </p>
                    <div className="mt-6 flex justify-center gap-3">
                        <NavLink
                            to={home}
                            className="rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
                        >
                            {user?.role === "employer" ? "Go to dashboard" : "Browse jobs"}
                        </NavLink>
                        <NavLink
                            to="/"
                            className="rounded-lg border border-border bg-surface px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:border-accent hover:text-accent"
                        >
                            Home
                        </NavLink>
                    </div>
                </div>
            </div>
        </>
    );
};

export default NotFound;
