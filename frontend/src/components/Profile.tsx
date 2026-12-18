import { useEffect, useMemo, useState, type ReactNode } from "react";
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
import Footer from "./Footer";
import ConfirmDialog from "./ConfirmDialog";
import PageHeader from "./ui/PageHeader";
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
  <div className="border-b border-border/70 py-3.5">
    <dt className="flex items-center gap-1.5 text-xs font-medium text-muted">
      {Icon && <Icon size={12} aria-hidden="true" />}
      {label}
    </dt>
    <dd className="mt-1 break-words text-sm font-medium text-ink">{value}</dd>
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
    <div className="flex min-h-dvh flex-col bg-bg">
      <Navbar />

      <PageHeader
        underNavbar
        width="5xl"
        eyebrow="Your profile"
        title={user.fullname || user.username}
        description={
          <>
            {user.jobTitle || "No title yet"}
            {user.location ? ` · ${user.location}` : ""}. This is what employers see when you apply.
          </>
        }
        actions={
          <>
            <Button
              type="button"
              variant="primary"
              size="md"
              leftIcon={<FiEdit2 size={14} aria-hidden="true" />}
              onClick={() => navigate("/profilecompleted")}
            >
              Edit profile
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="md"
              leftIcon={<FiLogOut size={14} aria-hidden="true" />}
              onClick={() => setShowConfirmPanel(true)}
            >
              Log out
            </Button>
          </>
        }
      />

      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-6 px-4 py-8 sm:px-6 lg:grid-cols-[18rem_1fr] lg:px-8">
        {/* Identity */}
        <aside className="rounded-2xl border border-border bg-surface p-6 shadow-card lg:sticky lg:top-24 lg:self-start">
          <div className="flex items-center gap-4">
            <div
              className="flex size-16 shrink-0 items-center justify-center rounded-full bg-accent-soft font-display text-xl font-semibold text-accent"
              aria-hidden="true"
            >
              {initials}
            </div>
            <div className="min-w-0">
              <p className="truncate font-display text-lg font-semibold text-ink">{user.fullname || user.username}</p>
              <p className="truncate text-sm text-muted">@{user.username}</p>
            </div>
          </div>

          <span
            className={`mt-5 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
              user.isProfileCompleted
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-amber-200 bg-amber-50 text-amber-800"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${user.isProfileCompleted ? "bg-emerald-500" : "bg-amber-500"}`}
              aria-hidden="true"
            />
            {user.isProfileCompleted ? "Profile complete" : "Profile incomplete"}
          </span>

          <dl className="mt-5 space-y-2.5 border-t border-border pt-5 text-sm">
            {[
              ["Role", user.role === "employer" ? "Employer" : "Job seeker"],
              ["Domain", user.domain || "Not selected"],
              ...(user.role === "employer" ? [["Company", user.companyName || "Not added"]] : []),
              ["Work preference", user.workPreference || "Not set"],
            ].map(([label, value]) => (
              <div key={label} className="flex justify-between gap-3">
                <dt className="text-muted">{label}</dt>
                <dd className="text-right font-medium text-ink">{value}</dd>
              </div>
            ))}
          </dl>

          {!user.isProfileCompleted && (
            <NavLink
              to="/profilecompleted"
              className="mt-6 inline-flex w-full items-center justify-center rounded-xl bg-accent-soft px-4 py-2.5 text-sm font-semibold text-accent transition-colors hover:bg-accent hover:text-white"
            >
              Finish setting up
            </NavLink>
          )}
        </aside>

        <div className="min-w-0 space-y-6">
          <Card title="Contact">
            <dl className="grid gap-x-8 sm:grid-cols-2">
              <Field label="Email" value={user.email} icon={FiMail} />
              <Field label="Phone" value={user.phone ? `+${user.phone.replace(/^\+/, "")}` : "Not added"} icon={FiPhone} />
              <Field label="Location" value={user.location || "Not added"} icon={FiMapPin} />
              <Field
                label="Gender"
                value={
                  user.gender === "custom"
                    ? "Prefer not to say"
                    : user.gender
                      ? user.gender.charAt(0).toUpperCase() + user.gender.slice(1)
                      : "Not added"
                }
                icon={FiUser}
              />
            </dl>
          </Card>

          <Card title="Professional">
            <dl className="grid gap-x-8 sm:grid-cols-2">
              <Field label="Title" value={user.jobTitle || "Not added"} icon={FiBriefcase} />
              <Field label="Domain" value={user.domain || "Not selected"} />
              <Field label="Experience" value={user.experienceYears || "Not added"} />
              <Field label="Education" value={user.education || "Not added"} />
              <Field label="Availability" value={user.availability || "Not added"} />
              <Field label="Work preference" value={user.workPreference || "Not set"} />
            </dl>

            {skillList.length > 0 && (
              <div className="mt-5">
                <h3 className="text-xs font-semibold text-muted">Skills</h3>
                <ul className="mt-2 flex flex-wrap gap-1.5">
                  {skillList.map((skill) => (
                    <li key={skill} className="rounded-md border border-border bg-bg px-2 py-1 text-xs font-medium text-ink">
                      {skill}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Card>

          <Card title="About">
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink/80">
              {user.bio || "No bio yet. A short summary of what you build and what you're looking for helps employers say yes."}
            </p>

            {(linkedinHref || portfolioHref) && (
              <div className="mt-5 flex flex-wrap gap-2 border-t border-border pt-5">
                {linkedinHref && (
                  <a
                    href={linkedinHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-bg"
                  >
                    <FiLinkedin size={14} aria-hidden="true" />
                    LinkedIn
                    <FiExternalLink size={12} className="text-muted" aria-hidden="true" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                )}
                {portfolioHref && (
                  <a
                    href={portfolioHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-bg"
                  >
                    <FiGlobe size={14} aria-hidden="true" />
                    Portfolio
                    <FiExternalLink size={12} className="text-muted" aria-hidden="true" />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                )}
              </div>
            )}
          </Card>
        </div>
      </main>

      <Footer />

      <ConfirmDialog
        open={showConfirmPanel}
        title="Log out?"
        message="You'll need to log in again to apply to jobs and see your applications."
        confirmLabel="Log out"
        onConfirm={confirmLogout}
        onCancel={() => setShowConfirmPanel(false)}
      />
    </div>
  );
};

const Card = ({ title, children }: { title: string; children: ReactNode }) => (
  <section className="rounded-2xl border border-border bg-surface p-6 shadow-card">
    <h2 className="mb-2 font-display text-lg font-semibold text-ink">{title}</h2>
    {children}
  </section>
);

export default Profile;
