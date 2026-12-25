import { useEffect } from "react";
import { Outlet, Navigate, useLocation } from "react-router-dom";
import { useAuth, type Role } from "../context/AuthContext";
import { useToast } from "../context/useToast";
import ConnectionError from "./ConnectionError";
import Loader from "./Loader";

type Props = {
    /** Only this role may enter; others are sent to their own home page. */
    role?: Role;
    /** Send users who have not finished the profile wizard to it first. */
    requireCompleteProfile?: boolean;
};

const RedirectWithToast = ({ to, message }: { to: string; message: string }) => {
    const toast = useToast();
    useEffect(() => {
        toast.info(message);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    return <Navigate to={to} replace />;
};

const ProtectedRoute = ({ role, requireCompleteProfile = false }: Props) => {
    const { user, loadingUser, sessionUnavailable, retrySession } = useAuth();
    const location = useLocation();

    if (loadingUser) return <Loader />;

    // Not knowing who this is differs from knowing they are signed out
    if (!user && sessionUnavailable) return <ConnectionError onRetry={retrySession} />;

    if (!user) {
        const next = encodeURIComponent(location.pathname + location.search);
        return <Navigate to={`/login?next=${next}`} replace />;
    }

    if (role && user.role !== role) {
        return role === "employer" ? (
            <RedirectWithToast to="/jobspage" message="That page is for employer accounts." />
        ) : (
            <RedirectWithToast to="/employer" message="That page is for job seeker accounts." />
        );
    }

    if (requireCompleteProfile && !user.isProfileCompleted) {
        return <RedirectWithToast to="/profilecompleted" message="Please complete your profile first." />;
    }

    return <Outlet />;
};

export default ProtectedRoute;
