import { useEffect, useMemo, useState } from "react";
import axios from "axios";
import { NavLink, useNavigate } from "react-router-dom";
import { FiBookmark } from "react-icons/fi";
import Navbar from "./Navbar";
import JobCard from "./JobCard";
import { API } from "../config/api";
import { useAuth } from "../context/AuthContext";
import type { Job } from "../constants/job";

const SavedJobs = () => {
    const navigate = useNavigate();
    const { user } = useAuth();
    const [jobs, setJobs] = useState<Job[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const load = async () => {
            try {
                const res = await axios.get(API.savedJobs, { withCredentials: true });
                setJobs(res.data.jobs || []);
            } catch {
                setError("Could not load your saved jobs. Please try again.");
            } finally {
                setLoading(false);
            }
        };
        void load();
    }, []);

    // Hide cards as soon as they are unsaved on this page
    const visible = useMemo(
        () => jobs.filter((j) => user?.savedJobs?.includes(j._id) ?? true),
        [jobs, user?.savedJobs]
    );

    return (
        <>
            <Navbar />
            <div className="min-h-screen bg-bg pt-20">
                <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
                    <div className="mb-8">
                        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                            Saved Jobs
                        </h1>
                        <p className="mt-2 text-muted">
                            {loading
                                ? "Loading…"
                                : `${visible.length} saved job${visible.length === 1 ? "" : "s"}`}
                        </p>
                    </div>

                    {loading ? (
                        <div className="space-y-4">
                            {[0, 1].map((i) => (
                                <div key={i} className="animate-pulse rounded-2xl border border-border bg-surface p-6">
                                    <div className="mb-3 h-5 w-2/3 rounded bg-border" />
                                    <div className="h-4 w-1/3 rounded bg-border" />
                                </div>
                            ))}
                        </div>
                    ) : error ? (
                        <p className="rounded-2xl border border-border bg-surface px-6 py-10 text-center text-sm text-muted">
                            {error}
                        </p>
                    ) : visible.length === 0 ? (
                        <div className="rounded-2xl border border-border bg-surface px-6 py-16 text-center">
                            <FiBookmark className="mx-auto mb-4 text-muted" size={40} />
                            <h3 className="font-display text-xl font-semibold text-ink">No Saved Jobs Yet</h3>
                            <p className="mt-2 text-sm text-muted">
                                Tap the bookmark on any job to keep it here for later.
                            </p>
                            <NavLink
                                to="/jobspage"
                                className="mt-6 inline-block rounded-lg bg-accent px-5 py-2.5 text-sm font-semibold text-white hover:bg-accent-hover"
                            >
                                Browse jobs
                            </NavLink>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            {visible.map((job) => (
                                <JobCard
                                    key={job._id}
                                    job={job}
                                    onOpen={() => navigate(`/jobdetail/${job._id}`, { state: { job } })}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </>
    );
};

export default SavedJobs;
