import { useEffect, useState } from "react";
import axios from "axios";
import { useNavigate, useParams } from "react-router-dom";
import { API } from "../config/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/useToast";
import { FiBriefcase } from "react-icons/fi";
import Button from "./Button";
import JobForm from "./JobForm";
import PageHeader from "./ui/PageHeader";
import EmptyState from "./ui/EmptyState";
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
            <div className="mx-auto flex min-h-[80dvh] max-w-lg items-center px-4 py-10">
                <div className="w-full">
                    <EmptyState
                        icon={FiBriefcase}
                        title="Job not found"
                        description="This listing doesn't exist, or it belongs to another employer."
                        action={
                            <Button type="button" variant="primary" onClick={() => navigate("/employer/updatejobs")}>
                                Back to my jobs
                            </Button>
                        }
                    />
                </div>
            </div>
        );
    }

    return (
        <>
            <PageHeader
                width="3xl"
                back={{ to: "/employer/updatejobs", label: "Manage jobs" }}
                eyebrow="Listing"
                title="Edit job"
                description="Changes are visible to job seekers right away. Close or reopen the listing from Manage jobs."
            />
            <div className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
                {status === "loading" || !initialValues ? (
                    <div className="space-y-4" aria-hidden="true">
                        <div className="h-48 animate-pulse rounded-2xl border border-border bg-surface" />
                        <div className="h-48 animate-pulse rounded-2xl border border-border bg-surface" />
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
        </>
    );
};

export default EditJob;
