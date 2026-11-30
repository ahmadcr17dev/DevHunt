import { useEffect, useMemo, useRef, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import PhoneInput from "react-phone-input-2";
import "react-phone-input-2/lib/style.css";
import {
  FiArrowLeft,
  FiArrowRight,
  FiBriefcase,
  FiGlobe,
  FiLinkedin,
  FiMapPin,
  FiUser,
} from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/useToast";
import { API } from "../config/api";
import FormField from "./FormFields";
import Button from "./Button";

interface ProfileFormData {
  username: string;
  fullname: string;
  gender: "male" | "female" | "custom";
  role: "jobseeker" | "employer";
  domain: string;
  bio: string;
  phone: string;
  location: string;
  jobTitle: string;
  experienceYears: string;
  skills: string;
  education: string;
  workPreference: "Remote" | "Onsite" | "Hybrid" | "Any";
  availability: string;
  linkedinUrl: string;
  portfolioUrl: string;
  companyName: string;
}

const STEPS = ["You", "Work", "Story"] as const;

const DOMAIN_OPTIONS = [
  { value: "", label: "Select domain" },
  { value: "Information Technology", label: "Information Technology" },
  { value: "Design & Creative", label: "Design & Creative" },
  { value: "Marketing & Sales", label: "Marketing & Sales" },
  { value: "Business & Management", label: "Business & Management" },
  { value: "Finance & Admin", label: "Finance & Admin" },
  { value: "Product & Data", label: "Product & Data" },
  { value: "Engineering", label: "Engineering" },
];

const EXPERIENCE_OPTIONS = [
  { value: "", label: "Select experience" },
  { value: "Fresher", label: "Fresher / Student" },
  { value: "0-1", label: "0–1 years" },
  { value: "1-3", label: "1–3 years" },
  { value: "3-5", label: "3–5 years" },
  { value: "5-8", label: "5–8 years" },
  { value: "8+", label: "8+ years" },
];

const EDUCATION_OPTIONS = [
  { value: "", label: "Select education" },
  { value: "High School", label: "High School" },
  { value: "Diploma", label: "Diploma" },
  { value: "Bachelor's", label: "Bachelor's" },
  { value: "Master's", label: "Master's" },
  { value: "PhD", label: "PhD" },
  { value: "Other", label: "Other" },
];

const AVAILABILITY_OPTIONS = [
  { value: "", label: "Select availability" },
  { value: "Immediately", label: "Immediately" },
  { value: "1 week", label: "In 1 week" },
  { value: "2 weeks", label: "In 2 weeks" },
  { value: "1 month", label: "In 1 month" },
  { value: "Flexible", label: "Flexible" },
];

const WORK_OPTIONS: ProfileFormData["workPreference"][] = [
  "Any",
  "Remote",
  "Hybrid",
  "Onsite",
];

const STEP_COPY = [
  {
    title: "Who are you?",
    sub: "Basics first — name, place, and how you’ll use DevHunt.",
  },
  {
    title: "What do you do?",
    sub: "Title, skills, and preferences that power better matches.",
  },
  {
    title: "Your story",
    sub: "A sharp bio and links make people want to reach out.",
  },
] as const;

const ProfileCompleted = () => {
  const { user, setUser } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const formTopRef = useRef<HTMLDivElement>(null);
  const [step, setStep] = useState(1);
  const [stepDir, setStepDir] = useState<"forward" | "back">("forward");
  const [submitting, setSubmitting] = useState(false);

  const [formData, setFormData] = useState<ProfileFormData>({
    username: "",
    fullname: "",
    gender: "male",
    role: "jobseeker",
    domain: "",
    bio: "",
    phone: "",
    location: "",
    jobTitle: "",
    experienceYears: "",
    skills: "",
    education: "",
    workPreference: "Any",
    availability: "",
    linkedinUrl: "",
    portfolioUrl: "",
    companyName: "",
  });

  useEffect(() => {
    if (!user) return;
    setFormData((prev) => ({
      username: user.username || prev.username,
      fullname: user.fullname || prev.fullname,
      gender: (user.gender as ProfileFormData["gender"]) || prev.gender,
      role: (user.role as ProfileFormData["role"]) || prev.role,
      domain: user.domain || prev.domain,
      bio: user.bio || prev.bio,
      phone: user.phone || prev.phone,
      location: user.location || prev.location,
      jobTitle: user.jobTitle || prev.jobTitle,
      experienceYears: user.experienceYears || prev.experienceYears,
      skills: user.skills || prev.skills,
      education: user.education || prev.education,
      workPreference:
        (user.workPreference as ProfileFormData["workPreference"]) ||
        prev.workPreference,
      availability: user.availability || prev.availability,
      linkedinUrl: user.linkedinUrl || prev.linkedinUrl,
      portfolioUrl: user.portfolioUrl || prev.portfolioUrl,
      companyName: user.companyName || prev.companyName,
    }));
  }, [user]);

  const scrollToForm = () => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    formTopRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "start",
    });
  };

  const goToStep = (next: number) => {
    if (next === step) return;
    setStepDir(next > step ? "forward" : "back");
    setStep(next);
    window.requestAnimationFrame(() => {
      scrollToForm();
    });
  };

  const initials = useMemo(() => {
    const parts = formData.fullname.trim().split(/\s+/).filter(Boolean);
    if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (formData.username || "DH").slice(0, 2).toUpperCase();
  }, [formData.fullname, formData.username]);

  const skillChips = useMemo(
    () =>
      formData.skills
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 6),
    [formData.skills]
  );

  const completion = useMemo(() => {
    const checks = [
      formData.fullname.trim(),
      formData.username.trim().length >= 7,
      formData.phone.trim(),
      formData.location.trim(),
      formData.jobTitle.trim(),
      formData.domain.trim(),
      formData.skills.trim(),
      formData.bio.trim().length >= 100,
      formData.role !== "employer" || formData.companyName.trim(),
    ];
    return Math.round((checks.filter(Boolean).length / checks.length) * 100);
  }, [formData]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const validateStep = (current: number) => {
    if (current === 1) {
      if (!formData.fullname.trim()) return "Full name is required";
      if (formData.username.trim().length < 7) return "Username must be at least 7 characters";
      if (!formData.phone.trim()) return "Phone number is required";
      if (!formData.location.trim()) return "Location is required";
      return null;
    }
    if (current === 2) {
      if (!formData.jobTitle.trim()) return "Professional title is required";
      if (!formData.domain.trim()) return "Domain is required";
      if (!formData.skills.trim()) return "Add at least one skill";
      if (formData.role === "employer" && !formData.companyName.trim()) {
        return "Company name is required for employer profiles";
      }
      return null;
    }
    if (formData.bio.trim().length < 100) return "Bio must be at least 100 characters";
    return null;
  };

  const goNext = () => {
    const error = validateStep(step);
    if (error) {
      toast.warning(error);
      return;
    }
    goToStep(Math.min(3, step + 1));
  };

  const goBack = () => goToStep(Math.max(1, step - 1));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const error = validateStep(3);
    if (error) {
      toast.warning(error);
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch(API.profileCompleted, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify(formData),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Profile update failed");

      setUser(data.user);
      toast.success(data.message || "Profile completed successfully");
      window.setTimeout(() => {
        if (data.user.role === "employer") navigate("/employer");
        else navigate("/jobspage");
      }, 900);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setSubmitting(false);
    }
  };

  const stepCopy = STEP_COPY[step - 1];

  return (
    <div className="profile-page relative min-h-dvh bg-bg">
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 hero-atmosphere" />
        <div className="absolute inset-0 hero-grid opacity-40" />
        <div className="hero-orb-a absolute -top-20 right-[-10%] size-72 bg-accent/20 blur-3xl sm:size-[28rem]" />
        <div className="hero-orb-b absolute bottom-[-15%] left-[-8%] size-64 bg-accent-soft blur-3xl sm:size-96" />
        <svg
          className="absolute inset-0 hidden size-full opacity-70 lg:block"
          viewBox="0 0 1440 900"
          preserveAspectRatio="xMidYMid slice"
          fill="none"
        >
          <path
            d="M40 720 C 280 560, 420 640, 640 460 S 1020 220, 1400 280"
            stroke="#059669"
            strokeOpacity="0.35"
            strokeWidth="2"
            className="hero-path"
          />
          <path
            d="M80 780 C 340 620, 500 680, 720 520 S 1100 300, 1380 380"
            stroke="#059669"
            strokeOpacity="0.15"
            strokeWidth="1.5"
            className="hero-path-soft"
          />
        </svg>
      </div>

      <div className="relative z-10 mx-auto flex min-h-dvh w-full max-w-6xl flex-col px-4 pb-10 pt-5 sm:px-6 sm:pb-12 sm:pt-7 lg:px-8 lg:pb-14 lg:pt-8">
        <header className="profile-fade-1 sticky top-0 z-20 -mx-4 border-b border-border/40 bg-bg/75 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-3 sm:gap-4">
            <div>
              <NavLink
                to="/"
                className="font-display text-3xl font-bold tracking-tight text-ink transition-colors hover:text-accent sm:text-4xl lg:text-5xl"
              >
                DevHunt
              </NavLink>
              <p className="mt-1 text-[0.6875rem] text-muted sm:text-xs">
                Finish your profile to unlock the platform
              </p>
            </div>

            <nav className="flex items-center gap-1 sm:gap-1.5" aria-label="Profile steps">
              {STEPS.map((label, index) => {
                const n = index + 1;
                const active = step === n;
                const done = step > n;
                return (
                  <button
                    key={label}
                    type="button"
                    onClick={() => {
                      if (n < step) goToStep(n);
                    }}
                    className={`profile-step-tab px-2.5 py-1.5 text-[0.6875rem] font-semibold tracking-wide sm:px-3 sm:text-xs ${
                      active
                        ? "bg-ink text-white"
                        : done
                          ? "text-accent hover:bg-accent-soft/60 hover:text-accent-hover"
                          : "cursor-default text-muted/60"
                    }`}
                  >
                    <span className="mr-1.5 tabular-nums opacity-70">0{n}</span>
                    {label}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="mt-3 h-px w-full overflow-hidden bg-border/60">
            <div
              className="profile-progress-line h-px bg-accent"
              style={{ width: `${(step / 3) * 100}%` }}
            />
          </div>
        </header>

        <div className="mt-6 grid flex-1 grid-cols-1 gap-8 lg:mt-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:items-start lg:gap-12 xl:gap-16">
          <aside className="profile-fade-2 order-2 lg:sticky lg:top-28 lg:order-1 lg:self-start">
            <div className="flex items-end gap-4">
              <div className="profile-avatar flex size-16 shrink-0 items-center justify-center bg-ink font-display text-xl font-bold text-white sm:size-[4.75rem] sm:text-2xl">
                {initials}
              </div>
              <div className="min-w-0 pb-1">
                <p className="profile-preview-text truncate font-display text-2xl font-semibold leading-tight text-ink sm:text-3xl">
                  {formData.fullname || "Your name"}
                </p>
                <p className="profile-preview-text mt-1 truncate text-xs text-accent sm:text-sm">
                  {formData.jobTitle || "Professional title"}
                  {formData.location ? ` · ${formData.location}` : ""}
                </p>
              </div>
            </div>

            <div className="mt-6 space-y-4 border-t border-border/60 pt-5">
              <div className="grid grid-cols-2 gap-x-5 gap-y-3.5 text-[0.6875rem] sm:text-xs">
                <div>
                  <p className="text-muted">Role</p>
                  <p className="profile-preview-text mt-0.5 font-medium capitalize text-ink">
                    {formData.role === "employer" ? "Employer" : "Job seeker"}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Domain</p>
                  <p className="profile-preview-text mt-0.5 font-medium text-ink">
                    {formData.domain || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Experience</p>
                  <p className="profile-preview-text mt-0.5 font-medium text-ink">
                    {formData.experienceYears || "—"}
                  </p>
                </div>
                <div>
                  <p className="text-muted">Preference</p>
                  <p className="profile-preview-text mt-0.5 font-medium text-ink">
                    {formData.workPreference}
                  </p>
                </div>
              </div>

              {skillChips.length > 0 && (
                <p className="profile-preview-text text-[0.6875rem] leading-relaxed text-ink/80 sm:text-xs">
                  {skillChips.join("  ·  ")}
                </p>
              )}

              <p className="profile-preview-text line-clamp-4 text-[0.6875rem] leading-relaxed text-muted sm:text-xs">
                {formData.bio ||
                  "Your bio will fill this space as you write — keep it clear and specific."}
              </p>
            </div>

            <div className="mt-7">
              <div className="mb-2 flex items-baseline justify-between gap-3">
                <p className="text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-muted">
                  Profile strength
                </p>
                <p className="font-display text-xl font-semibold tabular-nums text-ink sm:text-2xl">
                  {completion}%
                </p>
              </div>
              <div className="h-1.5 w-full overflow-hidden bg-border/80">
                <div
                  className="profile-progress-fill h-full bg-accent"
                  style={{ width: `${completion}%` }}
                />
              </div>
              <p className="mt-3 text-[0.6875rem] text-muted">
                Signed in as{" "}
                <span className="font-medium text-ink">{user?.email}</span>
              </p>
            </div>
          </aside>

          <form
            onSubmit={handleSubmit}
            className="profile-fade-3 order-1 flex flex-col lg:order-2"
          >
            <div ref={formTopRef} className="scroll-mt-28 sm:scroll-mt-32">
              <div className="mb-5 sm:mb-6">
                <p className="text-[0.625rem] font-semibold uppercase tracking-[0.18em] text-accent">
                  Step {step} of 3
                </p>
                <h1 className="mt-1.5 font-display text-2xl font-semibold text-ink sm:text-3xl">
                  {stepCopy.title}
                </h1>
                <p className="mt-1.5 max-w-md text-xs leading-relaxed text-muted sm:text-[0.8125rem]">
                  {stepCopy.sub}
                </p>
              </div>
            </div>

            <div
              key={step}
              className={`flex flex-1 flex-col gap-4 ${
                stepDir === "forward" ? "profile-step-forward" : "profile-step-back"
              }`}
            >
              {step === 1 && (
                <>
                  <div>
                    <p className="mb-2 text-[0.6875rem] font-medium text-muted">Joining as</p>
                    <div className="grid grid-cols-2 gap-2">
                      {(
                        [
                          { value: "jobseeker" as const, label: "Job Seeker" },
                          { value: "employer" as const, label: "Employer" },
                        ] as const
                      ).map((opt) => {
                        const on = formData.role === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() =>
                              setFormData((prev) => ({ ...prev, role: opt.value }))
                            }
                            className={`border px-3 py-2.5 text-left text-xs font-semibold transition-all duration-200 ${
                              on
                                ? "border-ink bg-ink text-white"
                                : "border-border/80 text-muted hover:border-ink/40 hover:text-ink"
                            }`}
                          >
                            {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
                    <FormField
                      label="Full Name *"
                      name="fullname"
                      icon={FiUser}
                      value={formData.fullname}
                      onChange={handleChange}
                      placeholder="Your full name"
                      required
                    />
                    <FormField
                      label="Username *"
                      name="username"
                      icon={FiUser}
                      value={formData.username}
                      onChange={handleChange}
                      minLength={7}
                      maxLength={15}
                      required
                    />
                    <FormField
                      as="select"
                      label="Gender *"
                      name="gender"
                      value={formData.gender}
                      onChange={handleChange}
                      required
                      options={[
                        { value: "male", label: "Male" },
                        { value: "female", label: "Female" },
                        { value: "custom", label: "Prefer not to say" },
                      ]}
                    />
                    <FormField
                      label="Location *"
                      name="location"
                      icon={FiMapPin}
                      value={formData.location}
                      onChange={handleChange}
                      placeholder="City, Country"
                      required
                    />
                    <div className="flex flex-col gap-1 sm:col-span-2">
                      <label className="block text-[0.6875rem] font-medium tracking-wide text-muted sm:text-xs">
                        Phone *
                      </label>
                      <PhoneInput
                        country="pk"
                        value={formData.phone}
                        onChange={(value) => setFormData({ ...formData, phone: value })}
                        inputProps={{ name: "phone", required: true }}
                        containerClass="w-full profile-phone"
                        inputClass="!w-full !h-auto !rounded-none !border-0 !border-b !border-border/70 !bg-transparent !py-2.5 !pl-12 !text-xs !text-ink !shadow-none !outline-none focus:!border-accent sm:!py-3 sm:!text-[0.8125rem]"
                        buttonClass="!rounded-none !border-0 !border-b !border-border/70 !bg-transparent hover:!bg-transparent"
                        dropdownClass="!rounded-none !border-border !text-xs"
                      />
                    </div>
                  </div>
                </>
              )}

              {step === 2 && (
                <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
                  <FormField
                    label="Professional Title *"
                    name="jobTitle"
                    icon={FiBriefcase}
                    value={formData.jobTitle}
                    onChange={handleChange}
                    placeholder="e.g. Frontend Developer"
                    required
                  />
                  <FormField
                    as="select"
                    label="Domain *"
                    name="domain"
                    value={formData.domain}
                    onChange={handleChange}
                    required
                    options={DOMAIN_OPTIONS}
                  />
                  <FormField
                    as="select"
                    label="Experience"
                    name="experienceYears"
                    value={formData.experienceYears}
                    onChange={handleChange}
                    options={EXPERIENCE_OPTIONS}
                  />
                  <FormField
                    as="select"
                    label="Education"
                    name="education"
                    value={formData.education}
                    onChange={handleChange}
                    options={EDUCATION_OPTIONS}
                  />
                  <FormField
                    as="select"
                    label="Availability"
                    name="availability"
                    value={formData.availability}
                    onChange={handleChange}
                    options={AVAILABILITY_OPTIONS}
                    containerClassName="sm:col-span-2"
                  />

                  <div className="sm:col-span-2">
                    <p className="mb-2 text-[0.6875rem] font-medium tracking-wide text-muted sm:text-xs">
                      Work Preference
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {WORK_OPTIONS.map((option) => {
                        const on = formData.workPreference === option;
                        return (
                          <button
                            key={option}
                            type="button"
                            onClick={() =>
                              setFormData((prev) => ({
                                ...prev,
                                workPreference: option,
                              }))
                            }
                            className={`px-3 py-1.5 text-[0.6875rem] font-semibold transition-all duration-200 ${
                              on
                                ? "bg-accent text-white"
                                : "bg-surface/80 text-muted ring-1 ring-border/80 hover:text-ink"
                            }`}
                          >
                            {option}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <FormField
                    label="Skills *"
                    name="skills"
                    value={formData.skills}
                    onChange={handleChange}
                    placeholder="React, TypeScript, Node.js"
                    hint="Comma-separated"
                    containerClassName="sm:col-span-2"
                    required
                  />

                  {formData.role === "employer" && (
                    <FormField
                      label="Company Name *"
                      name="companyName"
                      icon={FiBriefcase}
                      value={formData.companyName}
                      onChange={handleChange}
                      placeholder="Your company name"
                      containerClassName="sm:col-span-2"
                      required
                    />
                  )}
                </div>
              )}

              {step === 3 && (
                <div className="grid gap-3.5 sm:grid-cols-2 sm:gap-4">
                  <FormField
                    label="LinkedIn"
                    name="linkedinUrl"
                    type="url"
                    icon={FiLinkedin}
                    value={formData.linkedinUrl}
                    onChange={handleChange}
                    placeholder="https://linkedin.com/in/you"
                  />
                  <FormField
                    label="Portfolio"
                    name="portfolioUrl"
                    type="url"
                    icon={FiGlobe}
                    value={formData.portfolioUrl}
                    onChange={handleChange}
                    placeholder="https://your-site.com"
                  />
                  <FormField
                    as="textarea"
                    label="Bio *"
                    name="bio"
                    value={formData.bio}
                    onChange={handleChange}
                    rows={7}
                    minLength={100}
                    maxLength={1500}
                    placeholder="What you build, what you’re great at, and what you’re looking for next."
                    hint={`${formData.bio.length}/1500 · min 100`}
                    containerClassName="sm:col-span-2"
                    required
                  />
                </div>
              )}
            </div>

            <div className="mt-8 flex items-center justify-between gap-3 border-t border-border/50 pt-5">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={goBack}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted transition-colors hover:text-ink"
                >
                  <FiArrowLeft size={14} />
                  Back
                </button>
              ) : (
                <span className="text-[0.6875rem] text-muted">About 2 minutes</span>
              )}

              {step < 3 ? (
                <Button
                  type="button"
                  variant="primary"
                  size="md"
                  onClick={goNext}
                  rightIcon={<FiArrowRight size={14} />}
                  className="min-w-32"
                >
                  Continue
                </Button>
              ) : (
                <Button
                  type="submit"
                  variant="auth"
                  size="md"
                  loading={submitting}
                  loadingText="Saving…"
                  className="min-w-40"
                >
                  Save profile
                </Button>
              )}
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ProfileCompleted;
