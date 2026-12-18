import { useState } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import { FiAlertTriangle, FiLock } from "react-icons/fi";
import { API } from "../config/api";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/useToast";
import Button from "./Button";
import ConfirmDialog from "./ConfirmDialog";
import FormField from "./FormFields";
import Navbar from "./Navbar";
import PageHeader from "./ui/PageHeader";

const EMPTY_PASSWORDS = { currentPassword: "", newPassword: "", confirmPassword: "" };

const errorMessage = (err: unknown, fallback: string) =>
    (axios.isAxiosError(err) && (err.response?.data as { message?: string } | undefined)?.message) || fallback;

/** Change password and delete account. Job seekers see it with the top navbar, employers inside the dashboard. */
const AccountSettings = ({ withNavbar = false }: { withNavbar?: boolean }) => {
    const { user, setUser } = useAuth();
    const toast = useToast();
    const navigate = useNavigate();

    const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);
    const [passwordError, setPasswordError] = useState<string | null>(null);
    const [savingPassword, setSavingPassword] = useState(false);

    const [deletePassword, setDeletePassword] = useState("");
    const [deleteError, setDeleteError] = useState<string | null>(null);
    const [confirmDelete, setConfirmDelete] = useState(false);
    const [deleting, setDeleting] = useState(false);

    const onPasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setPasswords((prev) => ({ ...prev, [e.target.name]: e.target.value }));
        setPasswordError(null);
    };

    const submitPassword = async (e: React.FormEvent) => {
        e.preventDefault();
        if (passwords.newPassword !== passwords.confirmPassword) {
            setPasswordError("New passwords do not match");
            return;
        }
        if (passwords.newPassword === passwords.currentPassword) {
            setPasswordError("New password must be different from the current one");
            return;
        }
        setSavingPassword(true);
        try {
            const res = await axios.patch(API.changePassword, passwords, { withCredentials: true });
            setPasswords(EMPTY_PASSWORDS);
            toast.success(res.data?.message || "Password changed");
        } catch (err) {
            setPasswordError(errorMessage(err, "Could not change your password. Please try again."));
        } finally {
            setSavingPassword(false);
        }
    };

    const requestDelete = (e: React.FormEvent) => {
        e.preventDefault();
        if (!deletePassword) {
            setDeleteError("Enter your password to continue");
            return;
        }
        setConfirmDelete(true);
    };

    const deleteAccount = async () => {
        setDeleting(true);
        try {
            await axios.delete(API.deleteAccount, { data: { password: deletePassword }, withCredentials: true });
            setConfirmDelete(false);
            setUser(null);
            toast.success("Your account has been deleted");
            navigate("/", { replace: true });
        } catch (err) {
            setConfirmDelete(false);
            setDeleteError(errorMessage(err, "Could not delete your account. Please try again."));
        } finally {
            setDeleting(false);
        }
    };

    const isEmployer = user?.role === "employer";

    const content = (
        <>
            <PageHeader
                underNavbar={withNavbar}
                width="3xl"
                eyebrow="Account"
                title="Settings"
                description={
                    <>
                        Signed in as <span className="font-medium text-ink">{user?.username}</span> ({user?.email})
                    </>
                }
            />
            <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
                <section className="rounded-2xl border border-border bg-surface p-5 shadow-card sm:p-6">
                    <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
                        <FiLock size={16} aria-hidden="true" /> Change password
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                        You&apos;ll stay signed in here. Any other device using your account will be signed out.
                    </p>
                    <form onSubmit={submitPassword} className="mt-5 space-y-4">
                        <FormField
                            variant="default"
                            label="Current password"
                            name="currentPassword"
                            type="password"
                            value={passwords.currentPassword}
                            onChange={onPasswordChange}
                            autoComplete="current-password"
                            required
                        />
                        <FormField
                            variant="default"
                            label="New password"
                            name="newPassword"
                            type="password"
                            value={passwords.newPassword}
                            onChange={onPasswordChange}
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={72}
                            hint="8 to 72 characters"
                            required
                        />
                        <FormField
                            variant="default"
                            label="Confirm new password"
                            name="confirmPassword"
                            type="password"
                            value={passwords.confirmPassword}
                            onChange={onPasswordChange}
                            autoComplete="new-password"
                            minLength={8}
                            maxLength={72}
                            error={passwordError ?? undefined}
                            required
                        />
                        <Button type="submit" variant="primary" loading={savingPassword} loadingText="Saving…">
                            Change password
                        </Button>
                    </form>
                </section>

                <section className="rounded-2xl border border-danger/30 bg-surface p-5 sm:p-6">
                    <h2 className="flex items-center gap-2 font-display text-lg font-semibold text-danger">
                        <FiAlertTriangle size={16} aria-hidden="true" /> Delete account
                    </h2>
                    <p className="mt-1 text-sm text-muted">
                        {isEmployer
                            ? "This permanently deletes your account, every job you posted and all applications to those jobs."
                            : "This permanently deletes your account, your saved jobs and all of your applications."}{" "}
                        It can&apos;t be undone.
                    </p>
                    <form onSubmit={requestDelete} className="mt-5 space-y-4">
                        <FormField
                            variant="default"
                            label="Your password"
                            name="deletePassword"
                            type="password"
                            value={deletePassword}
                            onChange={(e) => {
                                setDeletePassword(e.target.value);
                                setDeleteError(null);
                            }}
                            autoComplete="current-password"
                            error={deleteError ?? undefined}
                            required
                        />
                        <button
                            type="submit"
                            className="inline-flex items-center justify-center rounded-lg border border-danger/50 px-4 py-2 text-sm font-semibold text-danger transition-colors hover:bg-danger hover:text-white cursor-pointer"
                        >
                            Delete my account
                        </button>
                    </form>
                </section>
            </div>
        </>
    );

    return (
        <>
            {withNavbar && <Navbar />}
            <div className="min-h-dvh bg-bg">{content}</div>
            <ConfirmDialog
                open={confirmDelete}
                tone="danger"
                title="Delete your account?"
                message="Everything listed above will be removed permanently. This can't be undone."
                confirmLabel="Delete forever"
                busy={deleting}
                onConfirm={deleteAccount}
                onCancel={() => setConfirmDelete(false)}
            />
        </>
    );
};

export default AccountSettings;
