import { useEffect, useMemo, useState } from "react";
import { NavLink, useNavigate, Navigate } from "react-router-dom";
import {
  FiBriefcase,
  FiEdit2,
  FiExternalLink,
  FiGlobe,
  FiLinkedin,
  FiLogOut,
  FiMail,
  FiMapPin,
  FiPhone,
  FiUser,
} from "react-icons/fi";
import axios from "axios";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/useToast";
import { API } from "../config/api";
import Navbar from "./Navbar";
import Loader from "./Loader";
import Button from "./Button";
import { safeUrl } from "../utils/url";

type ProfileUser = {
  _id: string;
  username: string;
  fullname: string;
  email: string;
  isProfileCompleted: boolean;
  role: "jobseeker" | "employer";
  phone: string;
  gender: "male" | "female" | "custom";
  location: string;
  domain: string;
  bio: string;
  jobTitle?: string;
  experienceYears?: string;
  skills?: string;
  education?: string;
  workPreference?: "Remote" | "Onsite" | "Hybrid" | "Any";
  availability?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  companyName?: string;
};

const Field = ({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: string;
  icon?: typeof FiUser;
}) => (
  <div className="border-b border-border/60 py-3.5">
    <div className="flex items-center gap-1.5 text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted">
      {Icon && <Icon size={11} aria-hidden="true" />}
      {label}
    </div>
    <p className="mt-1.5 text-xs font-medium text-ink sm:text-[0.8125rem]">{value}</p>
  </div>
);

const Profile = () => {
  const { user: contextUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [user, setUser] = useState<ProfileUser | null>(contextUser);
  const [showConfirmPanel, setShowConfirmPanel] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!contextUser) {
      setLoading(false);
      return;
    }

    let cancelled = false;

    const fetchProfile = async () => {
      setLoading(true);
      setError(null);
      try {
        const response = await axios.get(API.profile, {
          withCredentials: true,
        });
        if (!cancelled) setUser(response.data.user);
      } catch {
        if (!cancelled) {
          setError("Could not load your profile");
          toast.error("Could not load your profile");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchProfile();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- fetch once per signed-in user
  }, [contextUser?._id]);

  const initials = useMemo(() => {
    if (!user) return "DH";
    const parts = (user.fullname || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return user.username.slice(0, 2).toUpperCase();
  }, [user]);

  const skillList = useMemo(
    () =>
      (user?.skills || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean),
    [user?.skills]
  );

  if (!contextUser) return <Navigate to="/login" replace />;

  const confirmLogout = async () => {
    await logout();
    setShowConfirmPanel(false);
    navigate("/login", { replace: true });
  };

  if (loading && !user) return <Loader />;

  if (error && !user) {
    return (
      <div className="min-h-dvh bg-bg">
        <Navbar />
        <div className="mx-auto flex min-h-[70dvh] max-w-lg flex-col items-center justify-center px-4 text-center">
          <p className="font-display text-xl font-semibold text-ink">Profile unavailable</p>
          <p className="mt-2 text-xs text-muted sm:text-sm">{error}</p>
          <Button
            type="button"
            variant="primary"
            size="md"
            className="mt-6"
            onClick={() => window.location.reload()}
          >
            Try again
          </Button>
        </div>
      </div>
    );
  }

  if (!user) return <Loader />;

  const linkedinHref = safeUrl(user.linkedinUrl);
  const portfolioHref = safeUrl(user.portfolioUrl);

  return (
    <div className="relative min-h-dvh bg-bg">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 auth-atmosphere" />
        <div className="absolute inset-0 auth-grid opacity-30" />
        <div className="auth-orb-a absolute -top-24 right-[-8%] size-64 bg-accent/15 blur-3xl sm:size-96" />
        <div className="auth-orb-b absolute bottom-[-12%] left-[-6%] size-56 bg-accent-soft blur-3xl sm:size-80" />
      </div>

      <Navbar />

      <main className="relative z-10 mx-auto max-w-6xl px-4 pt-24 pb-12 sm:px-6 sm:pb-16 lg:px-8">
        <header className="mb-8 sm:mb-10">
          <p className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-accent">
            Account
          </p>
          <div className="mt-1.5 flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="font-display text-2xl font-semibold text-ink sm:text-3xl md:text-4xl">
                Your Profile
              </h1>
              <p className="mt-1.5 max-w-lg text-xs text-muted sm:text-[0.8125rem]">
                How you appear to employers and teams on DevHunt.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="primary"
                size="md"
                leftIcon={<FiEdit2 size={14} />}
                onClick={() => navigate("/profilecompleted")}
              >
                Edit profile
              </Button>
              <Button
                type="button"
                variant="secondary"
                size="md"
                leftIcon={<FiLogOut size={14} />}
                onClick={() => setShowConfirmPanel(true)}
              >
                Log out
              </Button>
            </div>
          </div>
        </header>

        <div className="grid gap-8 lg:grid-cols-[260px_1fr] lg:gap-12 xl:grid-cols-[280px_1fr]">
          {/* Identity rail */}
          <aside className="lg:sticky lg:top-24 lg:self-start">
            <div className="flex items-end gap-4">
              <div className="flex size-16 shrink-0 items-center justify-center bg-ink font-display text-xl font-bold text-white sm:size-20 sm:text-2xl">
                {initials}
              </div>
              <div className="min-w-0 pb-0.5">
                <p className="truncate font-display text-xl font-semibold text-ink sm:text-2xl">
                  {user.fullname || user.username}
                </p>
                <p className="mt-0.5 truncate text-xs text-muted">@{user.username}</p>
              </div>
            </div>

            <p className="mt-4 text-xs font-medium text-accent sm:text-[0.8125rem]">
              {user.jobTitle || "No title set"}
              {user.location ? ` · ${user.location}` : ""}
            </p>

            <div className="mt-5">
              <span
                className={`inline-flex items-center gap-2 px-2.5 py-1 text-[0.625rem] font-semibold uppercase tracking-wide ${
                  user.isProfileCompleted
                    ? "bg-accent-soft text-accent"
                    : "bg-amber-100 text-amber-800"
                }`}
              >
                <span
                  className={`size-1.5 ${
                    user.isProfileCompleted ? "bg-accent" : "bg-amber-600"
                  }`}
                />
                {user.isProfileCompleted ? "Complete" : "Incomplete"}
              </span>
            </div>

            <dl className="mt-6 space-y-3 border-t border-border/60 pt-5 text-[0.6875rem] sm:text-xs">
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Role</dt>
                <dd className="font-medium capitalize text-ink">
                  {user.role === "employer" ? "Employer" : "Job seeker"}
                </dd>
              </div>
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Domain</dt>
                <dd className="text-right font-medium text-ink">{user.domain || "—"}</dd>
              </div>
              {user.role === "employer" && (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Company</dt>
                  <dd className="text-right font-medium text-ink">
                    {user.companyName || "—"}
                  </dd>
                </div>
              )}
              <div className="flex justify-between gap-3">
                <dt className="text-muted">Preference</dt>
                <dd className="font-medium text-ink">{user.workPreference || "—"}</dd>
              </div>
            </dl>

            {!user.isProfileCompleted && (
              <NavLink
                to="/profilecompleted"
                className="mt-6 inline-flex text-xs font-semibold text-accent transition-colors hover:text-accent-hover"
              >
                Finish setup →
              </NavLink>
            )}
          </aside>

          {/* Details */}
          <section>
            <div className="border-t border-border/70 lg:border-t-0 lg:border-l lg:pl-10 xl:pl-12">
              <h2 className="font-display text-lg font-semibold text-ink sm:text-xl">
                Contact & basics
              </h2>
              <div className="mt-1 grid gap-x-8 sm:grid-cols-2">
                <Field label="Email" value={user.email} icon={FiMail} />
                <Field
                  label="Phone"
                  value={user.phone ? `+${user.phone}` : "Not provided"}
                  icon={FiPhone}
                />
                <Field
                  label="Location"
                  value={user.location || "Not provided"}
                  icon={FiMapPin}
                />
                <Field
                  label="Gender"
                  value={
                    user.gender === "custom"
                      ? "Prefer not to say"
                      : user.gender
                        ? user.gender.charAt(0).toUpperCase() + user.gender.slice(1)
                        : "—"
                  }
                  icon={FiUser}
                />
              </div>

              <h2 className="mt-8 font-display text-lg font-semibold text-ink sm:text-xl">
                Professional
              </h2>
              <div className="mt-1 grid gap-x-8 sm:grid-cols-2">
                <Field
                  label="Title"
                  value={user.jobTitle || "Not provided"}
                  icon={FiBriefcase}
                />
                <Field label="Domain" value={user.domain || "Not selected"} />
                <Field label="Experience" value={user.experienceYears || "—"} />
                <Field label="Education" value={user.education || "—"} />
                <Field label="Availability" value={user.availability || "—"} />
                <Field label="Work preference" value={user.workPreference || "—"} />
              </div>

              {skillList.length > 0 && (
                <div className="mt-6 border-t border-border/60 pt-5">
                  <p className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted">
                    Skills
                  </p>
                  <p className="mt-2 text-xs leading-relaxed text-ink sm:text-[0.8125rem]">
                    {skillList.join("  ·  ")}
                  </p>
                </div>
              )}

              <div className="mt-8 border-t border-border/60 pt-5">
                <p className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted">
                  Bio
                </p>
                <p className="mt-2 whitespace-pre-wrap text-xs leading-relaxed text-ink/90 sm:text-[0.8125rem]">
                  {user.bio ||
                    "No bio added yet. Add a short professional summary when you edit your profile."}
                </p>
              </div>

              {(linkedinHref || portfolioHref) && (
                <div className="mt-8 border-t border-border/60 pt-5">
                  <p className="text-[0.625rem] font-semibold uppercase tracking-[0.14em] text-muted">
                    Links
                  </p>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:gap-4">
                    {linkedinHref && (
                      <a
                        href={linkedinHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent transition-colors hover:text-accent-hover"
                      >
                        <FiLinkedin size={14} />
                        LinkedIn
                        <FiExternalLink size={11} />
                      </a>
                    )}
                    {portfolioHref && (
                      <a
                        href={portfolioHref}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent transition-colors hover:text-accent-hover"
                      >
                        <FiGlobe size={14} />
                        Portfolio
                        <FiExternalLink size={11} />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      {showConfirmPanel && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-ink/40 p-4 backdrop-blur-sm">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-title"
            className="w-full max-w-sm border border-border/70 bg-surface p-6 shadow-xl sm:p-7"
          >
            <div className="flex size-11 items-center justify-center bg-warning/10 text-warning">
              <FiLogOut size={20} />
            </div>
            <h2
              id="logout-title"
              className="mt-4 font-display text-lg font-semibold text-ink sm:text-xl"
            >
              Log out?
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-[0.8125rem]">
              You’ll need to sign in again to access your DevHunt account.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button type="button" variant="secondary" size="md" onClick={() => setShowConfirmPanel(false)}>
                Cancel
              </Button>
              <Button
                type="button"
                variant="primary"
                size="md"
                className="bg-warning! hover:bg-warning/90!"
                onClick={confirmLogout}
              >
                Yes, log out
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
