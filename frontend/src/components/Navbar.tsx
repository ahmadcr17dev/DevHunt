import { useEffect, useRef, useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { FiChevronDown, FiLogOut, FiMenu, FiSettings, FiUser, FiX } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import ConfirmDialog from "./ConfirmDialog";
import NotificationBell from "./NotificationBell";
import { initialsOf } from "../utils/format";

const Navbar = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [confirmLogout, setConfirmLogout] = useState(false);
  // Each menu remembers the page it was opened on, so navigating closes it without an effect
  const [mobileOpenOn, setMobileOpenOn] = useState<string | null>(null);
  const [menuOpenOn, setMenuOpenOn] = useState<string | null>(null);
  const mobileOpen = mobileOpenOn === location.pathname;
  const menuOpen = menuOpenOn === location.pathname;
  const setMobileOpen = (open: boolean) => setMobileOpenOn(open ? location.pathname : null);
  const setMenuOpen = (open: boolean) => setMenuOpenOn(open ? location.pathname : null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpenOn(null);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpenOn(null);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const doLogout = async () => {
    setConfirmLogout(false);
    await logout();
    navigate("/login", { replace: true });
  };

  const links =
    user?.role === "employer"
      ? [
          { to: "/jobspage", label: "Find jobs" },
          { to: "/employer", label: "Dashboard" },
        ]
      : user
        ? [
            { to: "/jobspage", label: "Find jobs" },
            { to: "/applications", label: "Applications" },
            { to: "/saved", label: "Saved" },
          ]
        : [{ to: "/jobspage", label: "Find jobs" }];

  const displayName = user?.fullname || user?.username || "";
  const settingsPath = user?.role === "employer" ? "/employer/settings" : "/settings";
  const profilePath = user?.role === "employer" ? "/employer/myaccount" : "/profile";

  const desktopLink = ({ isActive }: { isActive: boolean }) =>
    `relative rounded-md px-1 py-1 text-sm font-medium transition-colors after:absolute after:inset-x-1 after:-bottom-[17px] after:h-0.5 after:rounded-full after:transition-colors ${
      isActive ? "text-ink after:bg-accent" : "text-muted hover:text-ink after:bg-transparent"
    }`;

  const mobileLink = ({ isActive }: { isActive: boolean }) =>
    `flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
      isActive ? "bg-accent-soft text-accent" : "text-ink hover:bg-bg"
    }`;

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 border-b border-border/80 bg-surface/85 backdrop-blur-md supports-[backdrop-filter]:bg-surface/75">
        <nav aria-label="Main" className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          <NavLink
            to="/"
            className="flex items-center gap-2 rounded-md font-display text-xl font-bold tracking-tight text-ink transition-colors hover:text-accent"
          >
            <img src="/favicon.svg" alt="" className="size-7" />
            DevHunt
          </NavLink>

          {/* Desktop */}
          <div className="hidden items-center gap-7 md:flex">
            {links.map((l) => (
              <NavLink key={l.to} to={l.to} end={l.to === "/employer"} className={desktopLink}>
                {l.label}
              </NavLink>
            ))}
          </div>

          <div className="hidden items-center gap-3 md:flex">
            {user ? (
              <>
                <NotificationBell />
                <div ref={menuRef} className="relative">
                  <button
                    type="button"
                    onClick={() => setMenuOpen(!menuOpen)}
                    aria-haspopup="menu"
                    aria-expanded={menuOpen}
                    className="flex items-center gap-2 rounded-full border border-border bg-surface py-1 pl-1 pr-2.5 text-sm font-medium text-ink transition-colors hover:border-ink/20 cursor-pointer"
                  >
                    <span className="flex size-7 items-center justify-center rounded-full bg-ink text-[0.6875rem] font-bold text-white">
                      {initialsOf(displayName)}
                    </span>
                    <span className="max-w-28 truncate">{user.username}</span>
                    <FiChevronDown size={14} className={`text-muted transition-transform ${menuOpen ? "rotate-180" : ""}`} />
                  </button>

                  {menuOpen && (
                    <div
                      role="menu"
                      className="dialog-in absolute right-0 top-12 z-70 w-60 overflow-hidden rounded-xl border border-border bg-surface shadow-raised"
                    >
                      <div className="border-b border-border px-4 py-3">
                        <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
                        <p className="truncate text-xs text-muted">
                          {user.role === "employer" ? user.companyName || "Employer account" : "Job seeker"}
                        </p>
                      </div>
                      <div className="p-1.5">
                        <NavLink role="menuitem" to={profilePath} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink hover:bg-bg">
                          <FiUser size={15} className="text-muted" /> Profile
                        </NavLink>
                        <NavLink role="menuitem" to={settingsPath} className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-ink hover:bg-bg">
                          <FiSettings size={15} className="text-muted" /> Settings
                        </NavLink>
                      </div>
                      <div className="border-t border-border p-1.5">
                        <button
                          role="menuitem"
                          type="button"
                          onClick={() => {
                            setMenuOpen(false);
                            setConfirmLogout(true);
                          }}
                          className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm text-ink hover:bg-bg cursor-pointer"
                        >
                          <FiLogOut size={15} className="text-muted" /> Log out
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <NavLink to="/login" className="rounded-lg px-3 py-2 text-sm font-medium text-ink transition-colors hover:bg-bg">
                  Log in
                </NavLink>
                <NavLink
                  to="/register"
                  className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white shadow-card transition-colors hover:bg-accent-hover"
                >
                  Sign up
                </NavLink>
              </>
            )}
          </div>

          {/* Mobile */}
          <div className="flex items-center gap-2 md:hidden">
            {user && <NotificationBell />}
            <button
              type="button"
              className="inline-flex size-10 items-center justify-center rounded-lg border border-border text-ink cursor-pointer"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              aria-controls="mobile-menu"
              onClick={() => setMobileOpen(!mobileOpen)}
            >
              {mobileOpen ? <FiX size={18} /> : <FiMenu size={18} />}
            </button>
          </div>
        </nav>

        {mobileOpen && (
          <div id="mobile-menu" className="border-t border-border bg-surface px-4 pb-5 pt-3 shadow-raised md:hidden">
            {user && (
              <div className="mb-3 flex items-center gap-3 rounded-xl bg-bg px-3 py-3">
                <span className="flex size-10 items-center justify-center rounded-full bg-ink text-sm font-bold text-white">
                  {initialsOf(displayName)}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-ink">{displayName}</p>
                  <p className="truncate text-xs text-muted">@{user.username}</p>
                </div>
              </div>
            )}
            <div className="flex flex-col gap-1">
              {links.map((l) => (
                <NavLink key={l.to} to={l.to} end={l.to === "/employer"} className={mobileLink}>
                  {l.label}
                </NavLink>
              ))}
              {user ? (
                <>
                  <div className="my-2 border-t border-border" />
                  <NavLink to={profilePath} className={mobileLink}>
                    Profile
                  </NavLink>
                  <NavLink to={settingsPath} className={mobileLink}>
                    Settings
                  </NavLink>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      setConfirmLogout(true);
                    }}
                    className="flex items-center rounded-lg px-3 py-2.5 text-left text-sm font-medium text-ink hover:bg-bg cursor-pointer"
                  >
                    Log out
                  </button>
                </>
              ) : (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <NavLink to="/login" className="rounded-lg border border-border px-4 py-2.5 text-center text-sm font-semibold text-ink">
                    Log in
                  </NavLink>
                  <NavLink to="/register" className="rounded-lg bg-accent px-4 py-2.5 text-center text-sm font-semibold text-white">
                    Sign up
                  </NavLink>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <ConfirmDialog
        open={confirmLogout}
        title="Log out of DevHunt?"
        message="You'll need to sign in again to see your applications and notifications."
        confirmLabel="Log out"
        onConfirm={doLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </>
  );
};

export default Navbar;
