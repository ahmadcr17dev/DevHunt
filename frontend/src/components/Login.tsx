import { NavLink, useNavigate, useSearchParams } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useEffect, useState } from "react";
import { FiArrowLeft, FiUser, FiLock } from "react-icons/fi";
import FormField from "./FormFields";
import Button from "./Button";

const safeNextPath = (raw: string | null) => {
  if (!raw || !raw.startsWith("/") || raw.startsWith("//")) return null;
  return raw;
};

const Login = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = safeNextPath(searchParams.get("next"));
  const { login, ClearMessage, loadingUser, user } = useAuth();
  const [submitting, setSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });

  const routeAfterAuth = (authed: {
    isProfileCompleted: boolean;
    role: "jobseeker" | "employer";
  }) => {
    if (!authed.isProfileCompleted) {
      navigate("/profilecompleted", { replace: true });
      return;
    }
    if (returnTo) {
      navigate(returnTo, { replace: true });
      return;
    }
    if (authed.role === "employer") navigate("/employer", { replace: true });
    else navigate("/jobspage", { replace: true });
  };

  useEffect(() => {
    ClearMessage();
  }, [ClearMessage]);

  useEffect(() => {
    if (!loadingUser && user) {
      routeAfterAuth(user);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- run when session resolves
  }, [loadingUser, user, navigate, returnTo]);

  const HandleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const HandleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.username || !formData.password) return;

    setSubmitting(true);
    try {
      const loggedInUser = await login(formData);
      routeAfterAuth(loggedInUser);
    } catch {
      // error message comes from AuthContext
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-shell relative flex min-h-dvh bg-bg">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 auth-atmosphere" />
        <div className="absolute inset-0 auth-grid opacity-40 sm:opacity-50" />
        <div className="auth-orb-a absolute -left-24 -top-28 size-64 rounded-full bg-accent/20 blur-3xl sm:-left-16 sm:-top-20 sm:size-80" />
        <div className="auth-orb-b absolute -bottom-28 -right-20 size-56 rounded-full bg-accent-soft blur-3xl sm:-bottom-24 sm:-right-12 sm:size-72" />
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
              Pick Up Where Your Next Role Begins.
            </p>
            <p className="auth-fade-3 mt-3 text-sm leading-relaxed text-muted xl:mt-4">
              Sign in to browse focused developer jobs, manage applications, and keep your profile ready for teams that build.
            </p>

            <div className="auth-fade-4 mt-6 hidden space-y-2.5 xl:mt-8 xl:block xl:space-y-3">
              <div className="auth-chip flex items-center gap-3 rounded-2xl border border-border/80 bg-surface/70 px-4 py-3 backdrop-blur-sm">
                <span className="auth-pulse-dot size-2 rounded-full bg-accent" />
                <span className="text-sm font-medium text-ink">Curated roles, less noise</span>
              </div>
              <div className="auth-chip-delay flex items-center gap-3 rounded-2xl border border-border/80 bg-surface/70 px-4 py-3 backdrop-blur-sm">
                <span className="auth-pulse-dot size-2 rounded-full bg-accent" />
                <span className="text-sm font-medium text-ink">Built for developers & employers</span>
              </div>
            </div>
          </div>

          <p className="auth-fade-4 text-xs text-muted/80">
            &copy; {new Date().getFullYear()} DevHunt
          </p>
        </aside>

        <main className="flex w-full items-center justify-center py-2 sm:py-4 md:py-6">
          <div className="auth-panel relative flex w-full max-w-sm flex-col rounded-2xl border border-border/70 bg-surface/95 shadow-xl backdrop-blur-xl sm:max-w-md sm:rounded-3xl sm:shadow-2xl md:max-w-lg">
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
                    Account access
                  </p>
                  <h1 className="mt-1.5 font-display text-xl font-semibold text-ink sm:mt-2 sm:text-2xl md:text-3xl">
                    Welcome Back
                  </h1>
                  <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-muted sm:mt-2 sm:text-sm">
                    Log in to continue to your DevHunt account.
                  </p>
                </div>
              </div>

              <form
                className="auth-fade-3 auth-form mt-5 flex flex-col gap-3.5 sm:mt-7 sm:gap-5 md:mt-8"
                onSubmit={HandleLogin}
              >
                <FormField
                  label="Username"
                  name="username"
                  icon={FiUser}
                  placeholder="Enter your username"
                  value={formData.username}
                  onChange={HandleChange}
                  minLength={7}
                  maxLength={15}
                  required
                  autoComplete="username"
                />

                <FormField
                  label="Password"
                  name="password"
                  type="password"
                  icon={FiLock}
                  placeholder="Enter your password"
                  value={formData.password}
                  onChange={HandleChange}
                  minLength={8}
                  required
                  autoComplete="current-password"
                />

                <Button
                  type="submit"
                  variant="auth"
                  className="mt-0.5 sm:mt-1"
                  loading={submitting}
                  loadingText="Signing in…"
                >
                  Sign in
                </Button>
              </form>

              <p className="auth-fade-4 mt-5 text-center text-xs text-muted sm:mt-7 sm:text-sm md:mt-8">
                Don&apos;t have an account?{" "}
                <NavLink
                  to="/register"
                  className="font-semibold text-accent transition-colors hover:text-accent-hover"
                >
                  Create one
                </NavLink>
              </p>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default Login;
