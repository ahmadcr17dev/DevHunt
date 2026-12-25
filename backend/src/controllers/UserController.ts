import { Request, Response } from "express";
import UserModel from "../models/UserModel";
import bcrypt from "bcrypt";
import Jwt from "jsonwebtoken";
import { AuthRequest } from "../middlewares/AuthMiddleware";
import { refundRateLimits } from "../middlewares/RateLimit";
import { authCookieOptions, clearAuthCookieOptions } from "../utils/cookieOptions";
import { asString, EMAIL_REGEX, isDuplicateKeyError } from "../utils/sanitize";
import { deleteUserCascade } from "../utils/cascade";
import { isITCategory } from "../constants/categories";

const GENERIC_LOGIN_ERROR = "Invalid username or password";
const ROLES = ["jobseeker", "employer"] as const;
type Role = (typeof ROLES)[number];

/** bcrypt only uses the first 72 bytes, so longer passwords would be silently truncated. */
const passwordLengthError = (password: string): string | undefined => {
    if (password.length < 8) return "Password must be at least 8 characters";
    if (Buffer.byteLength(password, "utf8") > 72) return "Password must be at most 72 characters";
    return undefined;
};

/** A user document as the client may see it: everything except secrets. */
const toPublicUser = (user: { toObject(): unknown }) => {
    const { password: _password, passwordChangedAt: _changedAt, __v: _v, ...rest } = user.toObject() as Record<
        string,
        unknown
    >;
    return rest;
};

const register = async (req: Request, res: Response) => {
    try {
        const username = asString(req.body?.username);
        const email = asString(req.body?.email)?.toLowerCase();
        const password = typeof req.body?.password === "string" ? req.body.password : undefined;
        const confirmPassword = req.body?.confirmPassword;
        const roleInput = asString(req.body?.role) || "jobseeker";

        if (!username || !email || !password) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }

        if (!ROLES.includes(roleInput as Role)) {
            return res.status(400).json({ success: false, message: "Role must be jobseeker or employer" });
        }

        if (confirmPassword !== undefined && password !== confirmPassword) {
            return res.status(400).json({ success: false, message: "Passwords do not match" });
        }

        if (username.length < 7 || username.length > 15) {
            return res.status(400).json({
                success: false,
                message: "Username must be 7-15 characters",
            });
        }

        if (!EMAIL_REGEX.test(email)) {
            return res.status(400).json({ success: false, message: "Please enter a valid email" });
        }

        const lengthError = passwordLengthError(password);
        if (lengthError) {
            return res.status(400).json({ success: false, message: lengthError });
        }

        const [usernameExists, emailExists] = await Promise.all([
            UserModel.exists({ username }),
            UserModel.exists({ email }),
        ]);
        if (usernameExists) {
            return res.status(409).json({ success: false, message: "Username already exists" });
        }
        if (emailExists) {
            return res.status(409).json({ success: false, message: "Email already exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const user = await UserModel.create({
            username,
            email,
            password: hashedPassword,
            role: roleInput as Role,
        });

        return res.status(201).json({
            success: true,
            message: "Registration successful. You can sign in now.",
            user: {
                id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                isProfileCompleted: user.isProfileCompleted,
            },
        });
    } catch (error) {
        if (isDuplicateKeyError(error)) {
            return res.status(409).json({ success: false, message: "Username or email already exists" });
        }
        console.error("Register error:", error);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

const login = async (req: Request, res: Response) => {
    try {
        const username = asString(req.body?.username);
        const password = typeof req.body?.password === "string" ? req.body.password : undefined;

        if (!username || !password) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }

        if (username.length < 7) {
            return res.status(401).json({ success: false, message: GENERIC_LOGIN_ERROR });
        }

        const user = await UserModel.findOne({ username });
        if (!user) {
            return res.status(401).json({ success: false, message: GENERIC_LOGIN_ERROR });
        }

        const passwordMatches = await bcrypt.compare(password, user.password);
        if (!passwordMatches) {
            return res.status(401).json({ success: false, message: GENERIC_LOGIN_ERROR });
        }

        // Only failed logins use up the limit
        await refundRateLimits(res);

        const token = Jwt.sign({ id: user._id, role: user.role }, process.env.JWT_TOKEN!, {
            expiresIn: "7d",
        });

        // Cookie-only auth — the JWT is never returned in the response body
        res.cookie("token", token, authCookieOptions);

        // Same shape as GET /profile, so the app has the full profile (saved jobs,
        // company, contact details) straight after login, without a page reload.
        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: toPublicUser(user),
        });
    } catch (error) {
        console.error("Login error:", error);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

/** Works without a valid token so an expired session can always be cleared. */
const logout = async (_req: Request, res: Response) => {
    res.clearCookie("token", clearAuthCookieOptions);
    return res.status(200).json({ success: true, message: "Logout successful" });
};

const PROFILE_FIELDS = [
    "username",
    "fullname",
    "phone",
    "gender",
    "location",
    "domain",
    "bio",
    "jobTitle",
    "experienceYears",
    "skills",
    "education",
    "workPreference",
    "availability",
    "linkedinUrl",
    "portfolioUrl",
    "companyName",
] as const;

const ProfileCompleted = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user?._id) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        // Only string fields from the allowlist are accepted. `role` is intentionally
        // not editable: it is chosen once at registration.
        const update: Partial<Record<(typeof PROFILE_FIELDS)[number], string>> = {};
        for (const field of PROFILE_FIELDS) {
            const value = asString(req.body?.[field]);
            if (value !== undefined) update[field] = value;
        }

        const { fullname, phone, location, domain, bio, jobTitle, skills } = update;
        if (!fullname || !phone || !location || !domain || !bio || !jobTitle || !skills) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required profile fields",
            });
        }

        if (!isITCategory(domain)) {
            return res.status(400).json({ success: false, message: "Choose an IT domain from the list" });
        }

        if (bio.length < 100 || bio.length > 1500) {
            return res.status(400).json({
                success: false,
                message: "Bio must be between 100 and 1500 characters",
            });
        }

        for (const field of ["linkedinUrl", "portfolioUrl"] as const) {
            const value = update[field];
            if (!value) continue;
            const withScheme = /^https?:\/\//i.test(value) ? value : `https://${value}`;
            let ok = false;
            try {
                const url = new URL(withScheme);
                ok = (url.protocol === "http:" || url.protocol === "https:") && url.hostname.includes(".");
            } catch {
                ok = false;
            }
            if (!ok) {
                return res.status(400).json({
                    success: false,
                    message: `${field === "linkedinUrl" ? "LinkedIn" : "Portfolio"} URL must be a valid web address`,
                });
            }
            update[field] = withScheme;
        }

        if (req.user.role === "employer" && !update.companyName) {
            return res.status(400).json({
                success: false,
                message: "Company name is required for employer profiles",
            });
        }

        if (!update.username) delete update.username;

        const user = await UserModel.findByIdAndUpdate(
            req.user._id,
            { ...update, isProfileCompleted: true },
            { new: true, runValidators: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        return res.status(200).json({
            success: true,
            message: "Profile completed successfully",
            user,
        });
    } catch (error: unknown) {
        if (isDuplicateKeyError(error)) {
            return res.status(409).json({ success: false, message: "That username is already taken" });
        }
        if ((error as { name?: string })?.name === "ValidationError") {
            const errors = Object.values((error as { errors: Record<string, { path: string; message: string }> }).errors)
                .map((e) => ({ field: e.path, message: e.message }));
            return res.status(400).json({ success: false, message: "Validation failed", errors });
        }
        console.error("ProfileCompleted error:", error);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

const profileData = async (req: AuthRequest, res: Response) => {
    try {
        if (!req.user?._id) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        const user = await UserModel.findById(req.user._id).select("-password");

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        return res.status(200).json({ success: true, user });
    } catch (error) {
        console.error("Get profile error:", error);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

/** Signed-in user changes their password. Every other session is signed out; this one stays signed in. */
const changePassword = async (req: AuthRequest, res: Response) => {
    try {
        const currentPassword = typeof req.body?.currentPassword === "string" ? req.body.currentPassword : "";
        const newPassword = typeof req.body?.newPassword === "string" ? req.body.newPassword : "";
        const confirmPassword = req.body?.confirmPassword;

        if (!currentPassword || !newPassword) {
            return res.status(400).json({ success: false, message: "Current and new password are required" });
        }
        if (confirmPassword !== undefined && newPassword !== confirmPassword) {
            return res.status(400).json({ success: false, message: "New passwords do not match" });
        }
        const lengthError = passwordLengthError(newPassword);
        if (lengthError) return res.status(400).json({ success: false, message: lengthError });
        if (newPassword === currentPassword) {
            return res.status(400).json({ success: false, message: "New password must be different from the current one" });
        }

        const user = await UserModel.findById(req.user!._id);
        if (!user) return res.status(404).json({ success: false, message: "User not found" });

        if (!(await bcrypt.compare(currentPassword, user.password))) {
            return res.status(401).json({ success: false, message: "Current password is incorrect" });
        }

        // JWT "iat" has whole-second precision: truncate so the token issued below stays valid
        const changedAt = new Date(Math.floor(Date.now() / 1000) * 1000);
        user.password = await bcrypt.hash(newPassword, 10);
        user.passwordChangedAt = changedAt;
        await user.save({ validateBeforeSave: false });

        const token = Jwt.sign({ id: user._id, role: user.role }, process.env.JWT_TOKEN!, { expiresIn: "7d" });
        res.cookie("token", token, authCookieOptions);

        return res.status(200).json({
            success: true,
            message: "Password changed. Other devices have been signed out.",
        });
    } catch (error) {
        console.error("changePassword error:", error);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

/** Permanently delete the signed-in account and everything that belongs to it. Requires the password. */
const deleteAccount = async (req: AuthRequest, res: Response) => {
    try {
        const password = typeof req.body?.password === "string" ? req.body.password : "";
        if (!password) {
            return res.status(400).json({ success: false, message: "Enter your password to delete your account" });
        }

        const user = await UserModel.findById(req.user!._id);
        if (!user) return res.status(404).json({ success: false, message: "User not found" });

        if (!(await bcrypt.compare(password, user.password))) {
            return res.status(401).json({ success: false, message: "Password is incorrect" });
        }

        await deleteUserCascade(user._id, user.role);
        res.clearCookie("token", clearAuthCookieOptions);

        return res.status(200).json({ success: true, message: "Your account has been deleted" });
    } catch (error) {
        console.error("deleteAccount error:", error);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

export { register, login, logout, ProfileCompleted, profileData, changePassword, deleteAccount };
