import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { API } from "../config/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/useToast";
import Button from "./Button";
import JobForm from "./JobForm";
import { jobToFormValues, type JobFormValues } from "../constants/jobForm";
import type { Job } from "../constants/job";

const ownerIdOf = (employer: Job["employer"]): string | null => {
    if (!employer) return null;
    return typeof employer === "string" ? employer : employer._id ?? null;
};

const EditJob = () => {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const { user } = useAuth();
    const toast = useToast();
    const [initialValues, setInitialValues] = useState<JobFormValues | null>(null);
    const [status, setStatus] = useState<"loading" | "ready" | "notfound">("loading");

    useEffect(() => {
        if (!id) return;
        let cancelled = false;
        axios
            .get(`${API.getJobById}/${id}`, { withCredentials: true })
            .then((res) => {
                if (cancelled) return;
                const job = res.data?.job as Job | undefined;
                if (!job) return setStatus("notfound");
                const ownerId = ownerIdOf(job.employer);
                if (user?._id && ownerId && ownerId !== user._id) {
                    toast.error("You can only edit your own jobs");
                    navigate("/employer/updatejobs", { replace: true });
                    return;
                }
                setInitialValues(jobToFormValues(job));
                setStatus("ready");
            })
            .catch(() => {
                if (!cancelled) setStatus("notfound");
            });
        return () => {
            cancelled = true;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [id, user?._id]);

    if (!id || status === "notfound") {
        return (
            <div className="flex min-h-screen items-center justify-center bg-bg px-4">
                <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center">
                    <h1 className="font-display text-2xl font-semibold text-ink">Job Not Found</h1>
                    <p className="mt-2 text-sm text-muted">This listing doesn&apos;t exist or you can&apos;t edit it.</p>
                    <Button type="button" variant="primary" className="mt-6" onClick={() => navigate("/employer/updatejobs")}>
                        Back to my jobs
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-bg px-4 py-8 sm:px-6">
            <div className="mx-auto max-w-3xl">
                <div className="mb-8">
                    <p className="text-sm font-medium text-accent">Employer</p>
                    <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight text-ink sm:text-4xl">
                        Edit Job
                    </h1>
                    <p className="mt-2 text-sm text-muted">
                        Changes are visible to job seekers immediately. Open or close the listing from Manage Jobs.
                    </p>
                </div>

                {status === "loading" || !initialValues ? (
                    <div className="animate-pulse space-y-4">
                        <div className="h-40 rounded-2xl bg-border/70" />
                        <div className="h-40 rounded-2xl bg-border/70" />
                    </div>
                ) : (
                    <JobForm
                        mode="edit"
                        initialValues={initialValues}
                        onSubmit={async (payload) => {
                            const res = await axios.patch(`${API.updateJob}/${id}`, payload, { withCredentials: true });
                            return res.data?.message;
                        }}
                    />
                )}
            </div>
        </div>
    );
};

export default EditJob;
