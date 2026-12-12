import { useCallback, useState } from "react";
import axios from "axios";
import { useLocation, useNavigate } from "react-router-dom";
import { API } from "../config/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/useToast";

/** Saved-job state lives on the signed-in user (user.savedJobs) so every page stays in sync. */
export const useSavedJobs = () => {
    const { user, setUser } = useAuth();
    const toast = useToast();
    const navigate = useNavigate();
    const location = useLocation();
    const [pendingId, setPendingId] = useState<string | null>(null);

    const canSave = !user || user.role === "jobseeker";
    const isSaved = useCallback(
        (jobId: string) => !!user?.savedJobs?.includes(jobId),
        [user?.savedJobs]
    );

    const toggleSave = useCallback(
        async (jobId: string) => {
            if (!user) {
                toast.info("Sign in to save jobs");
                navigate(`/login?next=${encodeURIComponent(location.pathname)}`);
                return;
            }
            if (user.role !== "jobseeker") return;

            const saved = isSaved(jobId);
            setPendingId(jobId);
            try {
                const url = `${API.saveJob}/${jobId}/save`;
                const res = saved
                    ? await axios.delete(url, { withCredentials: true })
                    : await axios.post(url, {}, { withCredentials: true });
                const savedJobs = (res.data.savedJobs || []) as string[];
                setUser((prev) => (prev ? { ...prev, savedJobs } : prev));
                toast.success(saved ? "Removed from saved jobs" : "Job saved");
            } catch {
                toast.error("Could not update saved jobs. Please try again.");
            } finally {
                setPendingId(null);
            }
        },
        [user, isSaved, setUser, toast, navigate, location.pathname]
    );

    return { canSave, isSaved, toggleSave, pendingId };
};
