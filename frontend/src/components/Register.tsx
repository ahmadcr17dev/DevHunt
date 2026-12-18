import { NavLink, useNavigate } from "react-router-dom";
import React, { useEffect, useState } from "react";
import { useAuth, type Role } from "../context/AuthContext";
import { FiArrowLeft, FiUser, FiLock, FiMail, FiSearch, FiBriefcase } from "react-icons/fi";

const ROLE_OPTIONS = [
  { value: "jobseeker" as const, label: "Job seeker", hint: "Find and apply to jobs", icon: FiSearch },
  { value: "employer" as const, label: "Employer", hint: "Post jobs and hire", icon: FiBriefcase },
];
import FormField from "./FormFields";
import Button from "./Button";

const Register = () => {
  const { register, ClearMessage } = useAuth();
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState<{
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
    role: Role;
  }>({
    username: "",
    email: "",
    password: "",
    confirmPassword: "",
    role: "jobseeker",
  });

  useEffect(() => {
    ClearMessage();
  }, [ClearMessage]);

  const HandleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const HandleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    setSubmitting(true);
    try {
      const ok = await register(formData);
      if (ok) {
        navigate("/login");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell relative flex min-h-dvh bg-bg">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 auth-atmosphere" />
        <div className="absolute inset-0 auth-grid opacity-40 sm:opacity-50" />
        <div className="auth-orb-a absolute -top-28 -right-24 size-64 rounded-full bg-accent/20 blur-3xl sm:-top-20 sm:-right-16 sm:size-80" />
        <div className="auth-orb-b absolute -bottom-28 -left-20 size-56 rounded-full bg-accent-soft blur-3xl sm:-bottom-24 sm:-left-12 sm:size-72" />
      </div>

      <div className="relative z-10 mx-auto grid w-full max-w-6xl flex-1 grid-cols-1 items-center px-3 py-6 sm:px-6 sm:py-8 md:px-8 lg:grid-cols-2 lg:gap-6 lg:px-8 lg:py-8 xl:gap-10 xl:px-10">
        <aside className="auth-aside relative hidden flex-col justify-between self-stretch py-8 lg:flex xl:py-12">
          <NavLink
            to="/"
            className="auth-fade-1 inline-flex w-fit font-display text-xl font-bold tracking-tight text-ink transition-colors hover:text-accent xl:text-2xl"
          >
            DevHunt
          </NavLink>

          <div className="max-w-md">
            <p className="auth-fade-2 font-display text-2xl font-semibold leading-tight text-ink capitalize xl:text-3xl">
              Join A Job Board Built For How You Ship.
            </p>
            <p className="auth-fade-3 mt-3 text-sm leading-relaxed text-muted xl:mt-4">
              Create your account to explore focused developer roles, follow teams that matter, and keep your profile ready when opportunity hits.
            </p>

            <div className="auth-fade-4 mt-6 hidden space-y-2.5 xl:mt-8 xl:block xl:space-y-3">
              <div className="auth-chip flex items-center gap-3 rounded-2xl border border-border/80 bg-surface/70 px-4 py-3 backdrop-blur-sm">
                <span className="auth-pulse-dot size-2 rounded-full bg-accent" />
                <span className="text-sm font-medium text-ink">Free to start, ready in minutes</span>
              </div>
              <div className="auth-chip-delay flex items-center gap-3 rounded-2xl border border-border/80 bg-surface/70 px-4 py-3 backdrop-blur-sm">
                <span className="auth-pulse-dot size-2 rounded-full bg-accent" />
                <span className="text-sm font-medium text-ink">Seekers and employers, one place</span>
              </div>
            </div>
          </div>

          <p className="auth-fade-4 text-xs text-muted/80">
            &copy; {new Date().getFullYear()} DevHunt
          </p>
        </aside>

        <main className="flex w-full items-center justify-center py-2 sm:py-4 md:py-6">
          <div className="auth-panel auth-panel-register relative flex w-full max-w-sm flex-col rounded-2xl border border-border/70 bg-surface/95 shadow-xl backdrop-blur-xl sm:max-w-md sm:rounded-3xl sm:shadow-2xl md:max-w-lg">
            <div className="auth-panel-body flex flex-1 flex-col justify-between">
              <div>
                <div className="mb-6 flex flex-col gap-4 lg:hidden sm:mb-7 sm:gap-5">
                  <NavLink
                    to="/"
                    className="inline-flex w-fit items-center gap-2 text-xs font-medium text-muted transition-colors hover:text-accent sm:text-sm"
                  >
                    <FiArrowLeft size={15} />
                    Back to home
                  </NavLink>

                  <NavLink
                    to="/"
                    className="block font-display text-xl font-bold tracking-tight text-ink transition-colors hover:text-accent sm:text-2xl"
                  >
                    DevHunt
                  </NavLink>
                </div>

                <div className="auth-fade-2">
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-widest text-accent sm:text-xs">
                    Get started
                  </p>
                  <h1 className="mt-1.5 font-display text-xl font-semibold text-ink sm:mt-2 sm:text-2xl md:text-3xl">
                    Create Your Account
                  </h1>
                  <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted sm:mt-2 sm:text-sm">
                    Register to explore roles built for developers.
                  </p>
                </div>
              </div>

              <form
                className="auth-fade-3 auth-form mt-4 flex flex-col gap-3 sm:mt-6 sm:gap-4 md:mt-7"
                onSubmit={HandleSubmit}
              >
                <fieldset>
                  <legend className="mb-1.5 text-xs font-medium text-ink sm:text-sm">
                    I&apos;m joining as
                  </legend>
                  <div className="grid grid-cols-2 gap-2" role="radiogroup">
                    {ROLE_OPTIONS.map(({ value, label, hint, icon: Icon }) => {
                      const on = formData.role === value;
                      return (
                        <button
                          key={value}
                          type="button"
                          role="radio"
                          aria-checked={on}
                          onClick={() => setFormData((prev) => ({ ...prev, role: value }))}
                          className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-left transition-colors cursor-pointer ${
                            on
                              ? "border-accent bg-accent-soft/60 text-ink"
                              : "border-border bg-surface text-muted hover:border-accent/50 hover:text-ink"
                          }`}
                        >
                          <Icon className={`mt-0.5 shrink-0 ${on ? "text-accent" : ""}`} size={16} />
                          <span>
                            <span className="block text-xs font-semibold sm:text-sm">{label}</span>
                            <span className="block text-[0.6875rem] text-muted">{hint}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1.5 text-[0.6875rem] text-muted">
                    This can&apos;t be changed later.
                  </p>
                </fieldset>

                <FormField
                  label="Username"
                  name="username"
                  icon={FiUser}
                  placeholder="At least 7 characters"
                  value={formData.username}
                  onChange={HandleChange}
                  minLength={7}
                  maxLength={15}
                  required
                  autoComplete="username"
                />

                <FormField
                  label="Email"
                  name="email"
                  type="email"
                  icon={FiMail}
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={HandleChange}
                  required
                  autoComplete="email"
                />

                <FormField
                  label="Password"
                  name="password"
                  type="password"
                  icon={FiLock}
                  placeholder="At least 8 characters"
                  value={formData.password}
                  onChange={HandleChange}
                  minLength={8}
                  maxLength={72}
                  required
                  autoComplete="new-password"
                />

                <FormField
                  label="Confirm Password"
                  name="confirmPassword"
                  type="password"
                  icon={FiLock}
                  placeholder="Re-enter your password"
                  value={formData.confirmPassword}
                  onChange={HandleChange}
                  minLength={8}
                  maxLength={72}
                  required
                  autoComplete="new-password"
                />

                <Button
                  type="submit"
                  variant="auth"
                  className="mt-0.5 sm:mt-1"
                  loading={submitting}
                  loadingText="Creating account…"
                >
                  Create account
                </Button>
              </form>

              <p className="auth-fade-4 mt-4 text-center text-xs text-muted sm:mt-6 sm:text-sm md:mt-7">
                Already have an account?{" "}
                <NavLink
                  to="/login"
                  className="font-semibold text-accent transition-colors hover:text-accent-hover"
                >
                  Sign in
                </NavLink>
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Register;
