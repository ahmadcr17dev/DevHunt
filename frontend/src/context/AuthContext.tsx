import { createContext, useCallback, useContext, useEffect, useState } from "react";
import axios from "axios";
import { API } from "../config/api";
import { useToast } from "./useToast";

// ---- Types ----
interface User {
    _id: string;
    username: string;
    fullname: string;
    email: string;
    isProfileCompleted: boolean;
    role: "jobseeker" | "employer";
    phone: string;
    gender: "male" | "female" | "custom";
    location: string;
    domain: string;
    bio: string;
    savedJobs?: string[];
}

interface AuthContextType {
    user: User | null;
    setUser: React.Dispatch<React.SetStateAction<User | null>>;
    register: (data: RegisterData) => Promise<boolean>;
    login: (data: LoginData) => Promise<User>;
    error: string | null;
    success: string | null;
    logout: () => Promise<void>;
    ClearMessage: () => void;
    loadingUser: boolean;
}

interface RegisterData {
    username: string;
    email: string;
    password: string;
    confirmPassword: string;
}

interface LoginData {
    username: string;
    password: string;
}

const AuthContext = createContext<AuthContextType>(null!);

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
    const toast = useToast();
    const [user, setUser] = useState<User | null>(null);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [loadingUser, setLoadingUser] = useState(true);

    useEffect(() => {
        const fetchUser = async () => {
            try {
                const res = await axios.get(API.profile, { withCredentials: true });
                setUser(res.data.user);
            } catch {
                setUser(null);
            } finally {
                setLoadingUser(false);
            }
        };
        fetchUser();
    }, []);

    const register = async ({
        username,
        email,
        password,
        confirmPassword,
    }: RegisterData) => {
        setError(null);
        setSuccess(null);

        if (password !== confirmPassword) {
            const message = "Passwords do not match";
            setError(message);
            toast.warning(message);
            return false;
        }

        try {
            const response = await axios.post(
                API.register,
                { username, email, password, confirmPassword },
                { withCredentials: true }
            );

            const message = response.data.message || "Registration successful";
            setSuccess(message);
            toast.success(message);
            return true;
        } catch (err: unknown) {
            const message =
                axios.isAxiosError(err) && err.response?.data?.message
                    ? err.response.data.message
                    : "Registration failed. Please try again.";
            setError(message);
            setSuccess(null);
            toast.error(message);
            return false;
        }
    };

    const login = async ({ username, password }: LoginData): Promise<User> => {
        setError(null);
        setSuccess(null);

        try {
            const response = await axios.post(
                API.login,
                { username, password },
                { withCredentials: true }
            );
            const message = response.data.message || "Login successful";
            setSuccess(message);
            setUser(response.data.user);
            toast.success(message);
            return response.data.user;
        } catch (err: unknown) {
            const message =
                axios.isAxiosError(err) && err.response?.data?.message
                    ? err.response.data.message
                    : "Unable to sign in. Please try again.";
            setError(message);
            setSuccess(null);
            toast.error(message);
            throw err;
        }
    };

    const logout = async () => {
        try {
            await axios.post(API.logout, {}, { withCredentials: true });
            toast.success("Logged out successfully");
        } catch (error) {
            console.error("Logout failed: ", error);
            toast.warning("Signed out locally. Server logout may have failed.");
        } finally {
            setUser(null);
        }
    };

    const ClearMessage = useCallback(() => {
        setSuccess(null);
        setError(null);
    }, []);

    return (
        <AuthContext.Provider
            value={{
                user,
                setUser,
                register,
                error,
                logout,
                success,
                login,
                ClearMessage,
                loadingUser,
            }}
        >
            {children}
        </AuthContext.Provider>
    );
};

export const useAuth = (): AuthContextType => {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error("useAuth must be used within AuthProvider");
    }
    return context;
};
