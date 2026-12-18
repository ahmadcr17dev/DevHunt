import { NavLink } from "react-router-dom";
import { FiArrowRight, FiBell, FiBookmark, FiCheckCircle, FiEdit3, FiSearch, FiSend, FiUsers } from "react-icons/fi";
import Navbar from "../components/Navbar";
import HeroSection from "../components/HeroSection";
import Footer from "../components/Footer";
import { CATEGORIES } from "../constants/job";
import { CATEGORY_ICONS } from "../constants/categoryIcons";
import { useAuth } from "../context/AuthContext";

const SEEKER_STEPS = [
    { icon: FiSearch, title: "Search and filter", text: "Narrow down by skill, category, location and work type." },
    { icon: FiBookmark, title: "Save the good ones", text: "Bookmark roles and come back to them when you're ready." },
    { icon: FiSend, title: "Apply in one step", text: "Send your profile with an optional cover letter." },
    { icon: FiBell, title: "Hear back", text: "Get notified the moment an employer updates your status." },
];

const EMPLOYER_STEPS = [
    { icon: FiEdit3, title: "Post a role", text: "Salary range, skills and requirements in one clear form." },
    { icon: FiUsers, title: "Review applicants", text: "Full profiles, links and cover letters in one place." },
    { icon: FiCheckCircle, title: "Move them forward", text: "Mark applicants reviewed, accepted or not selected." },
];

const Home = () => {
    const { user } = useAuth();

    return (
        <div className="min-h-dvh bg-bg">
            <Navbar />
            <main>
                <HeroSection />

                {/* Categories */}
                <section className="border-t border-border bg-surface py-20" aria-labelledby="categories-title">
                    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                            <div>
                                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">Categories</p>
                                <h2 id="categories-title" className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                                    Every corner of IT, nothing else
                                </h2>
                            </div>
                            <NavLink
                                to="/jobspage"
                                className="inline-flex items-center gap-1.5 rounded-md text-sm font-semibold text-accent hover:text-accent-hover"
                            >
                                Browse all jobs <FiArrowRight size={15} aria-hidden="true" />
                            </NavLink>
                        </div>

                        <ul className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                            {CATEGORIES.map((category) => {
                                const Icon = CATEGORY_ICONS[category];
                                return (
                                    <li key={category}>
                                        <NavLink
                                            to={`/jobspage?category=${encodeURIComponent(category)}`}
                                            className="group flex items-center gap-4 rounded-2xl border border-border bg-bg/60 p-4 transition-all hover:-translate-y-0.5 hover:border-accent/40 hover:bg-surface hover:shadow-raised"
                                        >
                                            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-surface text-accent shadow-card transition-colors group-hover:bg-accent group-hover:text-white">
                                                <Icon size={20} aria-hidden="true" />
                                            </span>
                                            <span className="flex-1 text-sm font-semibold text-ink">{category}</span>
                                            <FiArrowRight
                                                size={16}
                                                className="text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                                                aria-hidden="true"
                                            />
                                        </NavLink>
                                    </li>
                                );
                            })}
                        </ul>
                    </div>
                </section>

                {/* How it works */}
                <section className="py-20" aria-labelledby="how-title">
                    <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
                        <div className="max-w-2xl">
                            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-accent">How it works</p>
                            <h2 id="how-title" className="mt-2 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                                Two sides, one short path
                            </h2>
                            <p className="mt-3 text-muted">
                                Job seekers and employers each get exactly the tools they need, and nothing that gets in
                                the way.
                            </p>
                        </div>

                        <div className="mt-12 grid gap-6 lg:grid-cols-2">
                            <StepsCard title="For job seekers" steps={SEEKER_STEPS} />
                            <StepsCard title="For employers" steps={EMPLOYER_STEPS} dark />
                        </div>
                    </div>
                </section>

                {/* Closing call to action */}
                {!user && (
                    <section className="px-4 pb-20 sm:px-6 lg:px-8">
                        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-3xl bg-ink px-6 py-14 text-center sm:px-12">
                            <div
                                className="pointer-events-none absolute inset-0 opacity-60"
                                aria-hidden="true"
                                style={{
                                    background:
                                        "radial-gradient(ellipse 60% 80% at 100% 0%, rgba(5,150,105,0.45), transparent 60%), radial-gradient(ellipse 50% 70% at 0% 100%, rgba(5,150,105,0.25), transparent 60%)",
                                }}
                            />
                            <div className="relative">
                                <h2 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                                    Your next role is one search away
                                </h2>
                                <p className="mx-auto mt-3 max-w-lg text-slate-300">
                                    Create a free profile in two minutes. Hiring? Post your first job today.
                                </p>
                                <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
                                    <NavLink
                                        to="/register"
                                        className="rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
                                    >
                                        Create free account
                                    </NavLink>
                                    <NavLink
                                        to="/jobspage"
                                        className="rounded-xl border border-white/20 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
                                    >
                                        Browse jobs first
                                    </NavLink>
                                </div>
                            </div>
                        </div>
                    </section>
                )}
            </main>
            <Footer />
        </div>
    );
};

const StepsCard = ({
    title,
    steps,
    dark = false,
}: {
    title: string;
    steps: { icon: typeof FiSearch; title: string; text: string }[];
    dark?: boolean;
}) => (
    <div className={`rounded-3xl border p-7 sm:p-8 ${dark ? "border-ink bg-ink text-white" : "border-border bg-surface"}`}>
        <h3 className={`font-display text-xl font-semibold ${dark ? "text-white" : "text-ink"}`}>{title}</h3>
        <ol className="mt-6 space-y-5">
            {steps.map((step, i) => (
                <li key={step.title} className="flex gap-4">
                    <span
                        className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                            dark ? "bg-white/10 text-emerald-300" : "bg-accent-soft text-accent"
                        }`}
                    >
                        <step.icon size={18} aria-hidden="true" />
                    </span>
                    <div>
                        <p className={`text-sm font-semibold ${dark ? "text-white" : "text-ink"}`}>
                            <span className="sr-only">Step {i + 1}: </span>
                            {step.title}
                        </p>
                        <p className={`mt-1 text-sm leading-relaxed ${dark ? "text-slate-300" : "text-muted"}`}>{step.text}</p>
                    </div>
                </li>
            ))}
        </ol>
    </div>
);

export default Home;
