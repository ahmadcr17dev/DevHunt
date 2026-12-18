import { useMemo, useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import worldCurrencies from "world-currencies";
import { useToast } from "../context/useToast";
import Button from "./Button";
import { CATEGORIES, JOB_TYPES, LOCATION_TYPES } from "../constants/job";
import { toLocalDateInput, type FieldError, type JobFormValues, type JobPayload } from "../constants/jobForm";

const FIELD_CLASS =
    "w-full rounded-xl border border-border bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-muted/70 outline-none transition-colors hover:border-ink/20 focus:border-accent";

type Props = {
    mode: "create" | "edit";
    initialValues: JobFormValues;
    /** Send the payload to the API; resolve with the server message. Throw (axios error) on failure. */
    onSubmit: (payload: JobPayload) => Promise<string | undefined>;
};

const JobForm = ({ mode, initialValues, onSubmit }: Props) => {
    const navigate = useNavigate();
    const toast = useToast();
    const [formData, setFormData] = useState<JobFormValues>(initialValues);
    const [errors, setErrors] = useState<FieldError[]>([]);
    const [saving, setSaving] = useState(false);
    const minExpireDate = useMemo(() => toLocalDateInput(new Date()), []);

    const currencyOptions = useMemo(
        () =>
            Object.values(worldCurrencies).map((currency) => {
                const code = currency.iso.code;
                const flag = code
                    .slice(0, 2)
                    .toUpperCase()
                    .split("")
                    .map((c) => String.fromCodePoint(0x1f1e6 + c.charCodeAt(0) - 65))
                    .join("");
                return { value: code, label: `${flag} — ${code}` };
            }),
        []
    );

    const getFieldError = (field: string) => errors.find((e) => e.field === field)?.message;

    const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
        const { name, value } = e.target;
        setFormData((prev) => ({ ...prev, [name]: value }));
        setErrors((prev) => prev.filter((err) => err.field !== name));
    };

    const validate = (): { payload?: JobPayload; errors: FieldError[] } => {
        const skills = formData.jobSkills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean);
        const minSalary = Number(formData.minSalary);
        const maxSalary = Number(formData.maxSalary);
        const errs: FieldError[] = [];

        if (!skills.length) errs.push({ field: "jobSkills", message: "Add at least one skill" });
        if (formData.minSalary === "" || Number.isNaN(minSalary) || minSalary < 0)
            errs.push({ field: "minSalary", message: "Enter a valid minimum salary" });
        if (formData.maxSalary === "" || Number.isNaN(maxSalary) || maxSalary < 0)
            errs.push({ field: "maxSalary", message: "Enter a valid maximum salary" });
        if (!Number.isNaN(minSalary) && !Number.isNaN(maxSalary) && maxSalary < minSalary)
            errs.push({ field: "maxSalary", message: "Max salary must be greater than or equal to min" });

        // Expire at the end of the chosen local day
        const expire = formData.expireAt ? new Date(`${formData.expireAt}T23:59:59`) : null;
        if (!expire || Number.isNaN(expire.getTime()))
            errs.push({ field: "expireAt", message: "Expiry date is required" });
        else if (expire.getTime() <= Date.now() && formData.expireAt !== initialValues.expireAt)
            errs.push({ field: "expireAt", message: "Expiry date must be today or later" });

        if (errs.length) return { errors: errs };

        return {
            errors: [],
            payload: {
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
                expireAt: expire!.toISOString(),
            },
        };
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        const { payload, errors: localErrors } = validate();
        if (!payload) {
            setErrors(localErrors);
            toast.warning("Please fix the highlighted fields and try again.");
            return;
        }

        setSaving(true);
        setErrors([]);
        try {
            const message = await onSubmit(payload);
            toast.success(message || (mode === "create" ? "Job posted" : "Job updated"));
            navigate("/employer/updatejobs");
        } catch (err: unknown) {
            const data = axios.isAxiosError(err)
                ? (err.response?.data as { message?: string; errors?: FieldError[] } | undefined)
                : undefined;
            if (data?.errors?.length) {
                setErrors(data.errors);
                toast.warning("Please fix the highlighted fields and try again.");
            } else if (axios.isAxiosError(err) && err.response?.status === 401) {
                // AuthContext already signed the user out and told them why
            } else {
                toast.error(data?.message || "Something went wrong. Please try again.");
            }
        } finally {
            setSaving(false);
        }
    };

    return (
        <form onSubmit={handleSubmit} className="space-y-6" noValidate={false}>
            <Section title="Basics" description="The title and company applicants see first.">
                <Field label="Job title" error={getFieldError("jobTitle")}>
                    <input
                        name="jobTitle"
                        placeholder="e.g. Senior React Developer"
                        className={FIELD_CLASS}
                        value={formData.jobTitle}
                        onChange={handleChange}
                        maxLength={120}
                        required
                    />
                </Field>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Company name" error={getFieldError("companyName")}>
                        <input
                            name="companyName"
                            placeholder="e.g. Acme Corp"
                            className={FIELD_CLASS}
                            value={formData.companyName}
                            onChange={handleChange}
                            maxLength={100}
                            required
                        />
                    </Field>
                    <Field label="Company location" error={getFieldError("companyLocation")}>
                        <input
                            name="companyLocation"
                            placeholder="e.g. Lahore, Pakistan"
                            className={FIELD_CLASS}
                            value={formData.companyLocation}
                            onChange={handleChange}
                            maxLength={100}
                            required
                        />
                    </Field>
                </div>

                <Field label="Job category" error={getFieldError("jobCategory")}>
                    <select
                        name="jobCategory"
                        value={formData.jobCategory}
                        onChange={handleChange}
                        className={FIELD_CLASS}
                        required
                    >
                        <option value="">Select category</option>
                        {CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                                {c}
                            </option>
                        ))}
                    </select>
                </Field>
            </Section>

            <Section title="Type and location" description="How and where the work happens.">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Job type" error={getFieldError("jobType")}>
                        <select name="jobType" className={FIELD_CLASS} value={formData.jobType} onChange={handleChange}>
                            {JOB_TYPES.map((t) => (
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
                            {LOCATION_TYPES.map((t) => (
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
                        placeholder="e.g. Karachi, or Remote (Worldwide)"
                        className={FIELD_CLASS}
                        value={formData.jobLocation}
                        onChange={handleChange}
                        maxLength={100}
                        required
                    />
                </Field>
            </Section>

            <Section title="Salary" description="Listings with a salary range get noticeably more applicants.">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Min salary" error={getFieldError("minSalary")}>
                        <input
                            name="minSalary"
                            type="number"
                            min={0}
                            placeholder="e.g. 50000"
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
                            placeholder="e.g. 90000"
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

            <Section title="Job details" description="Write one responsibility or requirement per line. Each line becomes a bullet.">
                <Field label="Skills (comma-separated)" error={getFieldError("jobSkills")}>
                    <input
                        name="jobSkills"
                        placeholder="e.g. React, Node.js, MongoDB"
                        className={FIELD_CLASS}
                        value={formData.jobSkills}
                        onChange={handleChange}
                        maxLength={1000}
                        required
                    />
                </Field>
                <Field label="Description" error={getFieldError("jobDescription")}>
                    <textarea
                        name="jobDescription"
                        placeholder="Describe the role, team, and what success looks like…"
                        rows={5}
                        className={FIELD_CLASS}
                        value={formData.jobDescription}
                        onChange={handleChange}
                        maxLength={5000}
                        required
                    />
                </Field>
                <Field label="Responsibilities" error={getFieldError("jobResponsibilities")}>
                    <textarea
                        name="jobResponsibilities"
                        placeholder="One responsibility per line…"
                        rows={4}
                        className={FIELD_CLASS}
                        value={formData.jobResponsibilities}
                        onChange={handleChange}
                        maxLength={5000}
                        required
                    />
                </Field>
                <Field label="Requirements" error={getFieldError("jobRequirements")}>
                    <textarea
                        name="jobRequirements"
                        placeholder="One requirement per line…"
                        rows={4}
                        className={FIELD_CLASS}
                        value={formData.jobRequirements}
                        onChange={handleChange}
                        maxLength={5000}
                        required
                    />
                </Field>
            </Section>

            <Section title="Listing expiry">
                <Field label="Expires on" error={getFieldError("expireAt")}>
                    <input
                        name="expireAt"
                        type="date"
                        className={FIELD_CLASS}
                        value={formData.expireAt}
                        onChange={handleChange}
                        min={minExpireDate}
                        required
                    />
                </Field>
                <p className="text-xs text-muted">
                    The listing stops accepting applications at the end of this day.
                </p>
            </Section>

            <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <Button
                    type="submit"
                    variant="primary"
                    size="lg"
                    className="flex-1"
                    loading={saving}
                    loadingText={mode === "create" ? "Posting…" : "Saving…"}
                >
                    {mode === "create" ? "Post job" : "Save changes"}
                </Button>
                <Button type="button" variant="secondary" size="lg" onClick={() => navigate("/employer/updatejobs")}>
                    Cancel
                </Button>
            </div>
        </form>
    );
};

const Section = ({
    title,
    description,
    children,
}: {
    title: string;
    description?: string;
    children: React.ReactNode;
}) => (
    <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
        <h2 className="font-display text-lg font-semibold text-ink">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted">{description}</p>}
        <div className="mt-5 space-y-4">{children}</div>
    </section>
);

const Field = ({ label, error, children }: { label: string; error?: string; children: React.ReactNode }) => (
    <label className="block">
        <span className="mb-1.5 block text-sm font-semibold text-ink">{label}</span>
        {children}
        {error && (
            <span role="alert" className="mt-1.5 block text-xs font-medium text-danger">
                {error}
            </span>
        )}
    </label>
);

export default JobForm;
