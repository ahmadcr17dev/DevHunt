import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { NavLink } from "react-router-dom";
import { FiAlertCircle, FiArrowRight, FiBookmark } from "react-icons/fi";
import Navbar from "./Navbar";
import Footer from "./Footer";
import JobCard from "./JobCard";
import PageHeader from "./ui/PageHeader";
import EmptyState from "./ui/EmptyState";
import { API } from "../config/api";
import { useAuth } from "../context/AuthContext";
import type { Job } from "../constants/job";

const SavedJobs = () => {
    const { user } = useAuth();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);

    useEffect(() => {
        let cancelled = false;
        const load = async () => {
            try {
                const res = await axios.get(API.savedJobs, { withCredentials: true });
                if (!cancelled) setJobs(res.data.jobs || []);
            } catch {
                if (!cancelled) setError(true);
            } finally {
                if (!cancelled) setLoading(false);
            }
        };
        void load();
        return () => {
            cancelled = true;
        };
    }, []);

    // Hide cards as soon as they are unsaved on this page
    const visible = useMemo(
        () => jobs.filter((j) => user?.savedJobs?.includes(j._id) ?? true),
        [jobs, user?.savedJobs]
    );

    return (
        <div className="flex min-h-dvh flex-col bg-bg">
            <Navbar />
            <PageHeader
                underNavbar
                width="4xl"
                eyebrow="Your shortlist"
                title="Saved jobs"
                description={
                    loading
                        ? "Loading your saved jobs…"
                        : visible.length > 0
                          ? `${visible.length} saved ${visible.length === 1 ? "job" : "jobs"}. Apply before they close.`
                          : "Jobs you bookmark appear here."
                }
            />

            <main className="mx-auto w-full max-w-4xl flex-1 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
                {loading ? (
                    <div className="space-y-3" aria-hidden="true">
                        {[0, 1].map((i) => (
                            <div key={i} className="animate-pulse rounded-2xl border border-border bg-surface p-6">
                                <div className="mb-3 h-5 w-2/3 rounded bg-border/70" />
                                <div className="h-4 w-1/3 rounded bg-border/70" />
                            </div>
                        ))}
                    </div>
                ) : error ? (
                    <EmptyState
                        tone="error"
                        icon={FiAlertCircle}
                        title="We couldn't load your saved jobs"
                        description="Check your connection and reload the page."
                    />
                ) : visible.length === 0 ? (
                    <EmptyState
                        icon={FiBookmark}
                        title="No saved jobs yet"
                        description="Use the bookmark on any job to keep it here and come back to it later."
                        action={
                            <NavLink
                                to="/jobspage"
                                className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-accent-hover"
                            >
                                Browse jobs
                                <FiArrowRight size={16} aria-hidden="true" />
                            </NavLink>
                        }
                    />
                ) : (
                    <ul className="space-y-3">
                        {visible.map((job) => (
                            <li key={job._id}>
                                <JobCard job={job} />
                            </li>
                        ))}
                    </ul>
                )}
            </main>

            <Footer />
        </div>
    );
};

export default SavedJobs;
