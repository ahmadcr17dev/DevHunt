import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import axios from "axios";
import { API } from "../config/api";
import { useToast } from "./useToast";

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
  jobTitle?: string;
  experienceYears?: string;
  skills?: string;
  education?: string;
  workPreference?: "Remote" | "Onsite" | "Hybrid" | "Any";
  availability?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  companyName?: string;
  savedJobs?: string[];
}

export type Role = "jobseeker" | "employer";

interface RegisterData {
  username: string;
  email: string;
  password: string;
  confirmPassword?: string;
  role: Role;
}

interface LoginData {
  username: string;
  password: string;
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

const AuthContext = createContext<AuthContextType>(null!);

/** 401s from these mean "wrong credentials", not "session expired". */
const SESSION_EXEMPT_URLS = [API.login, API.logout, API.changePassword, API.deleteAccount];

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);

  // The latest user, readable from the axios interceptor without re-registering it
  const userRef = useRef<User | null>(null);
  useEffect(() => {
    userRef.current = user;
  }, [user]);

  // Session expired or was revoked (e.g. password changed elsewhere): any 401 from
  // a protected endpoint while signed in clears the user. ProtectedRoute then sends
  // them to /login?next=..., and public pages simply show the signed-out state.
  useEffect(() => {
    const id = axios.interceptors.response.use(undefined, (err: unknown) => {
      if (
        axios.isAxiosError(err) &&
        err.response?.status === 401 &&
        userRef.current &&
        !SESSION_EXEMPT_URLS.some((url) => err.config?.url?.startsWith(url))
      ) {
        userRef.current = null;
        setUser(null);
        toast.warning("Your session has expired. Please sign in again.");
      }
      return Promise.reject(err);
    });
    return () => axios.interceptors.response.eject(id);
  }, [toast]);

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
    role,
  }: RegisterData) => {
    setError(null);
    setSuccess(null);

    if (confirmPassword !== undefined && password !== confirmPassword) {
      const message = "Passwords do not match";
      setError(message);
      toast.warning(message);
      return false;
    }

    try {
      const response = await axios.post(
        API.register,
        { username, email, password, confirmPassword, role },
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
    } catch (err) {
      console.error("Logout failed: ", err);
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

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return context;
};
