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
    FiSettings,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import NotificationBell from "./NotificationBell";
import ConfirmDialog from "./ConfirmDialog";

const navItems = [
    { name: "Overview", path: "/employer", icon: FiHome },
    { name: "Post a job", path: "/employer/createjob", icon: FiPlusSquare },
    { name: "Manage jobs", path: "/employer/updatejobs", icon: FiEdit },
    { name: "Statistics", path: "/employer/statistics", icon: FiBarChart2 },
    { name: "Company profile", path: "/employer/myaccount", icon: FiUser },
    { name: "Settings", path: "/employer/settings", icon: FiSettings },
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
                        className="flex w-full items-center gap-3 rounded-xl px-4 py-2.5 text-sm font-medium text-muted transition-colors hover:bg-bg hover:text-ink cursor-pointer"
                    >
                        <FiLogOut size={18} />
                        Log out
                    </button>
                </div>
            </aside>

            <ConfirmDialog
                open={showConfirmPanel}
                title="Log out of DevHunt?"
                message="You'll need to sign in again to manage your jobs and applicants."
                confirmLabel="Log out"
                onConfirm={confirmLogOut}
                onCancel={() => setShowConfirmPanel(false)}
            />
        </>
    );
};

export default EmployerSidebar;
