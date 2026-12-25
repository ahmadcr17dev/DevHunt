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
  /** The server could not be reached, so it is not known whether the visitor is signed in. */
  sessionUnavailable: boolean;
  retrySession: () => void;
}

const AuthContext = createContext<AuthContextType>(null!);

/** 401s from these mean "wrong credentials", not "session expired". */
const SESSION_EXEMPT_URLS = [API.login, API.logout, API.changePassword, API.deleteAccount];

/** Waits before asking again when the session check fails for any reason other than 401. */
const SESSION_RETRY_DELAYS_MS = [1000, 2000];

/** The signed-in user, or null if there is no valid session. Throws if the server cannot say. */
const fetchSessionUser = async (signal: AbortSignal): Promise<User | null> => {
  for (let attempt = 0; ; attempt++) {
    try {
      const res = await axios.get(API.profile, { withCredentials: true, signal });
      return res.data.user;
    } catch (err) {
      if (axios.isAxiosError(err) && err.response?.status === 401) return null;
      if (signal.aborted || attempt >= SESSION_RETRY_DELAYS_MS.length) throw err;
      await new Promise((resolve) => setTimeout(resolve, SESSION_RETRY_DELAYS_MS[attempt]));
    }
  }
};

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const toast = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [sessionUnavailable, setSessionUnavailable] = useState(false);
  const [sessionCheck, setSessionCheck] = useState(0);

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
        setSessionUnavailable(false);
        toast.warning("Your session has expired. Please sign in again.");
      }
      return Promise.reject(err);
    });
    return () => axios.interceptors.response.eject(id);
  }, [toast]);

  useEffect(() => {
    const controller = new AbortController();
    const checkSession = async () => {
      try {
        const sessionUser = await fetchSessionUser(controller.signal);
        // Nothing to clear when there is no session: someone may have signed in meanwhile
        if (!controller.signal.aborted && sessionUser) setUser(sessionUser);
      } catch {
        if (!controller.signal.aborted) setSessionUnavailable(true);
      } finally {
        if (!controller.signal.aborted) setLoadingUser(false);
      }
    };
    void checkSession();
    return () => controller.abort();
  }, [sessionCheck]);

  const retrySession = useCallback(() => {
    setSessionUnavailable(false);
    setLoadingUser(true);
    setSessionCheck((n) => n + 1);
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
      setSessionUnavailable(false);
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
        sessionUnavailable,
        retrySession,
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
