import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import worldCurrencies from "world-currencies";
import { API } from "../config/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/useToast";
import Button from "./Button";

interface JobFormData {
  jobTitle: string;
  companyName: string;
  companyLocation: string;
  jobType:
    | "Full Time"
    | "Part Time"
    | "Contract"
    | "Internship"
    | "Temporary"
    | "Fresher";
  jobLocation: string;
  jobLocationType: "Remote" | "Onsite" | "Hybrid";
  jobDescription: string;
  jobResponsibilities: string;
  jobRequirements: string;
  jobSkills: string;
  jobCategory: string;
  minSalary: string;
  maxSalary: string;
  salaryCurrency: string;
  salaryType: "Hourly" | "Monthly" | "Yearly";
  expireAt: string;
  status: "active" | "closed";
}

interface FieldError {
  field: string;
  message: string;
}

const FIELD_CLASS =
  "w-full rounded-lg border border-border bg-surface px-4 py-3 text-sm text-ink placeholder:text-muted/70 outline-none transition-colors focus:border-accent";

const LABEL_CLASS = "mb-2 block text-sm font-medium text-ink";

const EMPTY_FORM: JobFormData = {
  jobTitle: "",
  companyName: "",
  companyLocation: "",
  jobType: "Full Time",
  jobLocation: "",
  jobLocationType: "Onsite",
  jobDescription: "",
  jobResponsibilities: "",
  jobRequirements: "",
  jobSkills: "",
  jobCategory: "",
  minSalary: "",
  maxSalary: "",
  salaryCurrency: "USD",
  salaryType: "Monthly",
  expireAt: "",
  status: "active",
};

const MIN_EXPIRE_DATE = (() => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString().split("T")[0];
})();

const toDateInput = (value?: string) => {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().split("T")[0];
};

const employerIdOf = (employer: unknown): string | null => {
  if (!employer) return null;
  if (typeof employer === "string") return employer;
  if (typeof employer === "object" && employer !== null && "_id" in employer) {
    return String((employer as { _id: string })._id);
  }
  return null;
};

const EditJob = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const toast = useToast();

  const [formData, setFormData] = useState<JobFormData>(EMPTY_FORM);
  const [errors, setErrors] = useState<FieldError[]>([]);
  const [loadingJob, setLoadingJob] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notFound, setNotFound] = useState(false);

  const currencyOptions = useMemo(() => {
    return Object.values(worldCurrencies).map((currency) => {
      const code = currency.iso.code;
      const countryCode = code.slice(0, 2).toUpperCase();
      const flag = countryCode
        .split("")
        .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
        .join("");
      return {
        value: code,
        label: `${flag} — ${code}`,
      };
    });
  }, []);

  useEffect(() => {
    if (!id) {
      setNotFound(true);
      setLoadingJob(false);
      return;
    }

    let cancelled = false;

    const load = async () => {
      setLoadingJob(true);
      setNotFound(false);
      try {
        const res = await axios.get(`${API.getJobById}/${id}`, {
          withCredentials: true,
        });
        if (cancelled) return;

        const job = res.data?.job;
        if (!job) {
          setNotFound(true);
          return;
        }

        const ownerId = employerIdOf(job.employer);
        if (user?._id && ownerId && ownerId !== user._id) {
          toast.error("You can only edit your own jobs");
          navigate("/employer/updatejobs", { replace: true });
          return;
        }

        setFormData({
          jobTitle: job.jobTitle || "",
          companyName: job.companyName || "",
          companyLocation: job.companyLocation || "",
          jobType: job.jobType || "Full Time",
          jobLocation: job.jobLocation || "",
          jobLocationType: job.jobLocationType || "Onsite",
          jobDescription: job.jobDescription || "",
          jobResponsibilities: job.jobResponsibilities || "",
          jobRequirements: job.jobRequirements || "",
          jobSkills: Array.isArray(job.jobSkills)
            ? job.jobSkills.join(", ")
            : "",
          jobCategory: job.jobCategory || "",
          minSalary: String(job.minSalary ?? ""),
          maxSalary: String(job.maxSalary ?? ""),
          salaryCurrency: job.salaryCurrency || "USD",
          salaryType: job.salaryType || "Monthly",
          expireAt: toDateInput(job.expireAt),
          status: job.status === "closed" ? "closed" : "active",
        });
      } catch {
        if (!cancelled) {
          setNotFound(true);
          toast.error("Could not load job");
        }
      } finally {
        if (!cancelled) setLoadingJob(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, user?._id]);

  const getFieldError = (field: string) =>
    errors.find((e) => e.field === field)?.message;

  const handleChange = (
    e: React.ChangeEvent<
      HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
    >
  ) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => prev.filter((err) => err.field !== name));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!id) return;

    setSaving(true);
    setErrors([]);

    const skills = formData.jobSkills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const minSalary = Number(formData.minSalary);
    const maxSalary = Number(formData.maxSalary);
    const localErrors: FieldError[] = [];

    if (!skills.length) {
      localErrors.push({ field: "jobSkills", message: "Add at least one skill" });
    }
    if (Number.isNaN(minSalary) || minSalary < 0) {
      localErrors.push({
        field: "minSalary",
        message: "Enter a valid minimum salary",
      });
    }
    if (Number.isNaN(maxSalary) || maxSalary < 0) {
      localErrors.push({
        field: "maxSalary",
        message: "Enter a valid maximum salary",
      });
    }
    if (
      !Number.isNaN(minSalary) &&
      !Number.isNaN(maxSalary) &&
      maxSalary < minSalary
    ) {
      localErrors.push({
        field: "maxSalary",
        message: "Max salary must be greater than or equal to min",
      });
    }
    if (!formData.expireAt) {
      localErrors.push({
        field: "expireAt",
        message: "Expiry date is required",
      });
    }

    if (localErrors.length) {
      setErrors(localErrors);
      toast.warning("Please fix the highlighted fields and try again.");
      setSaving(false);
      return;
    }

    try {
      const response = await axios.patch(
        `${API.updateJob}/${id}`,
        {
          jobTitle: formData.jobTitle.trim(),
          companyName: formData.companyName.trim(),
          companyLocation: formData.companyLocation.trim(),
          jobType: formData.jobType,
          jobLocation: formData.jobLocation.trim(),
          jobLocationType: formData.jobLocationType,
          jobDescription: formData.jobDescription.trim(),
          jobResponsibilities: formData.jobResponsibilities.trim(),
          jobRequirements: formData.jobRequirements.trim(),
          jobSkills: skills,
          jobCategory: formData.jobCategory,
          minSalary,
          maxSalary,
          salaryCurrency: formData.salaryCurrency,
          salaryType: formData.salaryType,
          expireAt: new Date(formData.expireAt).toISOString(),
          status: formData.status,
        },
        { withCredentials: true }
      );

      toast.success(response.data.message || "Job updated");
      window.setTimeout(() => {
        navigate("/employer/updatejobs");
      }, 700);
    } catch (err: unknown) {
      if (axios.isAxiosError(err)) {
        const data = err.response?.data as
          | { message?: string; errors?: FieldError[] }
          | undefined;
        if (data?.errors?.length) {
          setErrors(data.errors);
          toast.warning("Please fix the highlighted fields and try again.");
        } else if (err.response?.status === 404) {
          toast.error(data?.message || "Job not found or unauthorized");
        } else if (err.response?.status === 403) {
          toast.error(data?.message || "Access denied");
        } else {
          toast.error(data?.message || "Could not update job");
        }
      } else {
        toast.error("Could not update job");
      }
    } finally {
      setSaving(false);
    }
  };

  if (loadingJob) {
    return (
      <div className="min-h-screen bg-bg px-4 py-8 sm:px-6">
        <div className="mx-auto max-w-3xl animate-pulse space-y-4">
          <div className="h-4 w-24 rounded bg-border" />
          <div className="h-10 w-2/3 rounded bg-border" />
          <div className="h-40 rounded-2xl bg-border/70" />
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg px-4">
        <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center">
          <h1 className="font-display text-2xl font-semibold text-ink">
            Job not found
          </h1>
          <p className="mt-2 text-sm text-muted">
            This listing doesn&apos;t exist or you can&apos;t edit it.
          </p>
          <Button
            type="button"
            variant="primary"
            className="mt-6"
            onClick={() => navigate("/employer/updatejobs")}
          >
            Back to my jobs
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-bg">
      <div className="relative overflow-hidden border-b border-border">
        <div
          className="pointer-events-none absolute inset-0 opacity-90"
          aria-hidden="true"
          style={{
            background:
              "radial-gradient(ellipse 70% 60% at 90% 0%, rgba(14,124,123,0.12), transparent 55%), radial-gradient(ellipse 50% 40% at 0% 100%, rgba(231,244,243,0.85), transparent 50%)",
          }}
        />
        <div className="relative mx-auto max-w-3xl px-4 py-8 sm:px-6 sm:py-10">
          <p className="text-sm font-medium text-accent">Employer</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
            Edit Job
          </h1>
          <p className="mt-2 text-sm text-muted">
            Update your listing. Changes go live after you save.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          <Section title="Basic Information">
            <Field label="Job title" error={getFieldError("jobTitle")}>
              <input
                name="jobTitle"
                placeholder="e.g. Senior React Developer"
                className={FIELD_CLASS}
                value={formData.jobTitle}
                onChange={handleChange}
                required
              />
            </Field>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Company name" error={getFieldError("companyName")}>
                <input
                  name="companyName"
                  className={FIELD_CLASS}
                  value={formData.companyName}
                  onChange={handleChange}
                  required
                />
              </Field>
              <Field
                label="Company location"
                error={getFieldError("companyLocation")}
              >
                <input
                  name="companyLocation"
                  className={FIELD_CLASS}
                  value={formData.companyLocation}
                  onChange={handleChange}
                  required
                />
              </Field>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Job category" error={getFieldError("jobCategory")}>
                <select
                  name="jobCategory"
                  value={formData.jobCategory}
                  onChange={handleChange}
                  className={FIELD_CLASS}
                  required
                >
                  <option value="">Select category</option>
                  <option value="Information Technology">
                    Information Technology
                  </option>
                  <option value="Design & Creative">Design & Creative</option>
                  <option value="Marketing & Sales">Marketing & Sales</option>
                  <option value="Business & Management">
                    Business & Management
                  </option>
                  <option value="Finance & Admin">Finance & Admin</option>
                  <option value="Healthcare">Healthcare</option>
                  <option value="Education">Education</option>
                  <option value="Engineering">Engineering</option>
                </select>
              </Field>
              <Field label="Status" error={getFieldError("status")}>
                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                  className={FIELD_CLASS}
                >
                  <option value="active">Active</option>
                  <option value="closed">Closed</option>
                </select>
              </Field>
            </div>
          </Section>

          <Section title="Type & Location">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Job type" error={getFieldError("jobType")}>
                <select
                  name="jobType"
                  className={FIELD_CLASS}
                  value={formData.jobType}
                  onChange={handleChange}
                >
                  {[
                    "Full Time",
                    "Part Time",
                    "Contract",
                    "Internship",
                    "Temporary",
                    "Fresher",
                  ].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Work type" error={getFieldError("jobLocationType")}>
                <select
                  name="jobLocationType"
                  className={FIELD_CLASS}
                  value={formData.jobLocationType}
                  onChange={handleChange}
                >
                  {["Remote", "Onsite", "Hybrid"].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label="Job location" error={getFieldError("jobLocation")}>
              <input
                name="jobLocation"
                className={FIELD_CLASS}
                value={formData.jobLocation}
                onChange={handleChange}
                required
              />
            </Field>
          </Section>

          <Section title="Salary">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <Field label="Min salary" error={getFieldError("minSalary")}>
                <input
                  name="minSalary"
                  type="number"
                  min={0}
                  className={FIELD_CLASS}
                  value={formData.minSalary}
                  onChange={handleChange}
                  required
                />
              </Field>
              <Field label="Max salary" error={getFieldError("maxSalary")}>
                <input
                  name="maxSalary"
                  type="number"
                  min={0}
                  className={FIELD_CLASS}
                  value={formData.maxSalary}
                  onChange={handleChange}
                  required
                />
              </Field>
              <Field label="Currency" error={getFieldError("salaryCurrency")}>
                <select
                  name="salaryCurrency"
                  className={FIELD_CLASS}
                  value={formData.salaryCurrency}
                  onChange={handleChange}
                >
                  {currencyOptions.map(({ value, label }) => (
                    <option key={value} value={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Salary type" error={getFieldError("salaryType")}>
                <select
                  name="salaryType"
                  className={FIELD_CLASS}
                  value={formData.salaryType}
                  onChange={handleChange}
                >
                  <option value="Hourly">Per hour</option>
                  <option value="Monthly">Per month</option>
                  <option value="Yearly">Per year</option>
                </select>
              </Field>
            </div>
          </Section>

          <Section title="Job Details">
            <Field
              label="Skills (comma-separated)"
              error={getFieldError("jobSkills")}
            >
              <input
                name="jobSkills"
                className={FIELD_CLASS}
                value={formData.jobSkills}
                onChange={handleChange}
                required
              />
            </Field>
            <Field label="Description" error={getFieldError("jobDescription")}>
              <textarea
                name="jobDescription"
                rows={5}
                className={FIELD_CLASS}
                value={formData.jobDescription}
                onChange={handleChange}
                required
              />
            </Field>
            <Field
              label="Responsibilities"
              error={getFieldError("jobResponsibilities")}
            >
              <textarea
                name="jobResponsibilities"
                rows={4}
                className={FIELD_CLASS}
                value={formData.jobResponsibilities}
                onChange={handleChange}
                required
              />
            </Field>
            <Field
              label="Requirements"
              error={getFieldError("jobRequirements")}
            >
              <textarea
                name="jobRequirements"
                rows={4}
                className={FIELD_CLASS}
                value={formData.jobRequirements}
                onChange={handleChange}
                required
              />
            </Field>
          </Section>

          <Section title="Listing Expiry">
            <Field label="Expire at" error={getFieldError("expireAt")}>
              <input
                name="expireAt"
                type="date"
                className={FIELD_CLASS}
                value={formData.expireAt}
                onChange={handleChange}
                min={MIN_EXPIRE_DATE}
                required
              />
            </Field>
          </Section>

          <div className="flex flex-col gap-3 pt-2 sm:flex-row">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              className="flex-1"
              loading={saving}
              loadingText="Saving…"
            >
              Save changes
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => navigate("/employer/updatejobs")}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

const Section = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => (
  <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
    <h2 className="mb-4 font-display text-lg font-semibold text-ink">{title}</h2>
    <div className="space-y-4">{children}</div>
  </section>
);

const Field = ({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) => (
  <div>
    <label className={LABEL_CLASS}>{label}</label>
    {children}
    {error && (
      <p className="mt-1.5 text-xs font-medium text-warning">{error}</p>
    )}
  </div>
);

export default EditJob;
