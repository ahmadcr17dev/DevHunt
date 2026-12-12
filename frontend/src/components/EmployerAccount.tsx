import { NavLink } from "react-router-dom";
import { FiMail, FiPhone, FiMapPin, FiBriefcase, FiTag, FiEdit2, FiLinkedin, FiGlobe, FiUser } from "react-icons/fi";
import { useAuth } from "../context/AuthContext";
import { safeUrl } from "../utils/url";
import Loader from "./Loader";

/** Employer profile. Data comes from AuthContext, which loads /api/auth/profile and is updated after edits. */
const EmployerAccount = () => {
    const { user } = useAuth();
    if (!user) return <Loader />;

    const linkedin = safeUrl(user.linkedinUrl);
    const website = safeUrl(user.portfolioUrl);
    const initials = (user.fullname || user.username)
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((p) => p[0]?.toUpperCase())
        .join("");

    return (
        <div className="min-h-screen bg-bg">
            <div className="border-b border-border bg-surface">
                <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
                    <p className="text-sm font-medium text-accent">Employer</p>
                    <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                        My Account
                    </h1>
                </div>
            </div>

            <div className="mx-auto grid max-w-5xl gap-6 px-4 py-8 sm:px-6 lg:grid-cols-3">
                <aside className="rounded-2xl border border-border bg-surface p-6">
                    <div className="flex flex-col items-center text-center">
                        <div className="flex size-20 items-center justify-center rounded-full bg-ink font-display text-2xl font-bold text-white">
                            {initials || "DH"}
                        </div>
                        <h2 className="mt-4 font-display text-xl font-semibold text-ink">
                            {user.fullname || "No name added"}
                        </h2>
                        <p className="text-sm text-muted">@{user.username}</p>
                        {user.companyName && (
                            <p className="mt-2 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 text-xs font-semibold text-accent">
                                {user.companyName}
                            </p>
                        )}
                    </div>

                    <dl className="mt-6 space-y-2 border-t border-border pt-5 text-sm">
                        {[
                            { icon: FiBriefcase, label: "Role", value: "Employer" },
                            { icon: FiUser, label: "Title", value: user.jobTitle },
                            { icon: FiTag, label: "Domain", value: user.domain },
                        ].map(({ icon: Icon, label, value }) => (
                            <div key={label} className="flex items-center justify-between rounded-lg bg-bg px-3 py-2">
                                <dt className="flex items-center gap-2 text-muted">
                                    <Icon size={14} /> {label}
                                </dt>
                                <dd className="font-medium text-ink">{value || "—"}</dd>
                            </div>
                        ))}
                    </dl>

                    <NavLink
                        to="/profilecompleted"
                        className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
                    >
                        <FiEdit2 size={14} />
                        Edit profile
                    </NavLink>
                </aside>

                <div className="space-y-6 lg:col-span-2">
                    <section className="rounded-2xl border border-border bg-surface p-6">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">Contact</h3>
                        <div className="mt-4 grid gap-3 md:grid-cols-2">
                            <InfoCard icon={<FiMail size={15} />} label="Email" value={user.email} />
                            <InfoCard
                                icon={<FiPhone size={15} />}
                                label="Phone"
                                value={user.phone ? `+${user.phone.replace(/^\+/, "")}` : "Not provided"}
                            />
                            <InfoCard icon={<FiMapPin size={15} />} label="Location" value={user.location || "Not provided"} />
                            <InfoCard icon={<FiBriefcase size={15} />} label="Company" value={user.companyName || "Not provided"} />
                        </div>
                        {(linkedin || website) && (
                            <div className="mt-4 flex flex-wrap gap-4 text-sm">
                                {linkedin && (
                                    <a href={linkedin} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-accent hover:text-accent-hover">
                                        <FiLinkedin size={14} /> LinkedIn
                                    </a>
                                )}
                                {website && (
                                    <a href={website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 font-semibold text-accent hover:text-accent-hover">
                                        <FiGlobe size={14} /> Website
                                    </a>
                                )}
                            </div>
                        )}
                    </section>

                    <section className="rounded-2xl border border-border bg-surface p-6">
                        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted">About</h3>
                        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink/80">
                            {user.bio || "No bio added yet."}
                        </p>
                    </section>
                </div>
            </div>
        </div>
    );
};

const InfoCard = ({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) => (
    <div className="rounded-xl bg-bg p-4">
        <div className="mb-1 flex items-center gap-2 text-muted">
            {icon}
            <p className="text-xs font-medium uppercase tracking-wide">{label}</p>
        </div>
        <p className="break-all text-sm font-semibold text-ink">{value}</p>
    </div>
);

export default EmployerAccount;
