import { useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import {
    FiHome,
    FiPlusSquare,
    FiEdit,
    FiBarChart2,
    FiLogOut,
    FiMenu,
    FiUser,
    FiX,
    FiSearch,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";
import Button from "./Button";

const navItems = [
    { name: "Overview", path: "/employer", icon: FiHome },
    { name: "Post a Job", path: "/employer/createjob", icon: FiPlusSquare },
    { name: "Manage Jobs", path: "/employer/updatejobs", icon: FiEdit },
    { name: "Statistics", path: "/employer/statistics", icon: FiBarChart2 },
    { name: "My Account", path: "/employer/myaccount", icon: FiUser },
];

const EmployerSidebar = () => {
    const [open, setOpen] = useState(false);
    const [showConfirmPanel, setShowConfirmPanel] = useState(false);
    const navigate = useNavigate();
    const location = useLocation();
    const { user, logout } = useAuth();

    const confirmLogOut = async () => {
        setShowConfirmPanel(false);
        await logout();
        navigate("/login", { replace: true });
    };

    const isActivePath = (path: string) => {
        if (path === "/employer") {
            return location.pathname === "/employer" || location.pathname === "/employer/getmyjobs";
        }
        return location.pathname === path || location.pathname.startsWith(path + "/");
    };

    const brand = (
        <NavLink
            to="/"
            onClick={() => setOpen(false)}
            className="font-display text-xl font-bold tracking-tight text-ink transition-colors hover:text-accent"
        >
            DevHunt
        </NavLink>
    );

    return (
        <>
            {/* Mobile top bar */}
            <div className="fixed inset-x-0 top-0 z-40 flex items-center justify-between border-b border-border bg-surface/95 px-4 py-3 backdrop-blur-md md:hidden">
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    aria-label="Open menu"
                    className="inline-flex items-center justify-center rounded-lg border border-border p-2 text-ink cursor-pointer"
                >
                    <FiMenu size={18} />
                </button>
                {brand}
                <NotificationBell />
            </div>

            {open && (
                <div
                    onClick={() => setOpen(false)}
                    className="fixed inset-0 z-40 bg-ink/40 backdrop-blur-sm md:hidden"
                    aria-hidden="true"
                />
            )}

            <aside
                className={`fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-border bg-surface transition-transform duration-300 ease-in-out md:sticky md:top-0 md:h-dvh md:translate-x-0 ${
                    open ? "translate-x-0" : "-translate-x-full"
                }`}
            >
                <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    {brand}
                    <div className="flex items-center gap-2">
                        <div className="hidden md:block">
                            <NotificationBell align="left" />
                        </div>
                        <button
                            type="button"
                            onClick={() => setOpen(false)}
                            aria-label="Close menu"
                            className="rounded-lg p-1.5 text-muted hover:text-ink md:hidden cursor-pointer"
                        >
                            <FiX size={18} />
                        </button>
                    </div>
                </div>

                <div className="border-b border-border px-5 py-3">
                    <p className="truncate text-sm font-semibold text-ink">
                        {user?.companyName || user?.fullname || user?.username}
                    </p>
                    <p className="text-xs text-muted">Employer account</p>
                </div>

                <nav className="flex flex-1 flex-col gap-1 overflow-y-auto p-3">
                    {navItems.map(({ name, path, icon: Icon }) => {
                        const active = isActivePath(path);
                        return (
                            <NavLink
                                key={name}
                                to={path}
                                onClick={() => setOpen(false)}
                                className={`flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                                    active
                                        ? "bg-accent-soft text-accent"
                                        : "text-muted hover:bg-bg hover:text-ink"
                                }`}
                            >
                                <Icon size={18} />
                                {name}
                            </NavLink>
                        );
                    })}

                    <NavLink
                        to="/jobspage"
                        onClick={() => setOpen(false)}
                        className="mt-2 flex items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-bg hover:text-ink"
                    >
                        <FiSearch size={18} />
                        Browse public jobs
                    </NavLink>
                </nav>

                <div className="border-t border-border p-3">
                    <button
                        type="button"
                        onClick={() => setShowConfirmPanel(true)}
                        className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-warning transition-colors hover:bg-warning/10 cursor-pointer"
                    >
                        <FiLogOut size={18} />
                        Logout
                    </button>
                </div>
            </aside>

            {showConfirmPanel && (
                <div className="fixed inset-0 z-60 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
                    <div
                        role="dialog"
                        aria-modal="true"
                        className="w-full max-w-sm rounded-2xl border border-border bg-surface p-6 shadow-lg"
                    >
                        <h2 className="font-display text-xl font-semibold text-ink">Sign Out?</h2>
                        <p className="mt-2 text-sm text-muted">You will be logged out of your DevHunt account.</p>
                        <div className="mt-6 flex gap-3">
                            <Button type="button" variant="primary" className="flex-1" onClick={confirmLogOut}>
                                Logout
                            </Button>
                            <Button
                                type="button"
                                variant="secondary"
                                className="flex-1"
                                onClick={() => setShowConfirmPanel(false)}
                            >
                                Cancel
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default EmployerSidebar;
