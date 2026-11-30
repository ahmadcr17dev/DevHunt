import { Request, Response } from "express";
import UserModel from "../models/UserModel";
import bcrypt from "bcrypt";
import Jwt from "jsonwebtoken";
import { AuthRequest } from "../middlewares/AuthMiddleware";
import { authCookieOptions, clearAuthCookieOptions } from "../utils/cookieOptions";

const GENERIC_LOGIN_ERROR = "Invalid username or password";

const register = async (req: Request, res: Response) => {
    try {
        const { username, email, password, confirmPassword } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }

        if (confirmPassword !== undefined && password !== confirmPassword) {
            return res.status(400).json({ success: false, message: "Passwords do not match" });
        }

        if (username.length < 7) {
            return res.status(400).json({
                success: false,
                message: "Username must be at least 7 characters",
            });
        }

        if (password.length < 8) {
            return res.status(400).json({
                success: false,
                message: "Password must be at least 8 characters",
            });
        }

        const normalizedEmail = String(email).trim().toLowerCase();

        const UsernameExists = await UserModel.findOne({ username });
        if (UsernameExists) {
            return res.status(400).json({ success: false, message: "Username already exists" });
        }

        const EmailExists = await UserModel.findOne({ email: normalizedEmail });
        if (EmailExists) {
            return res.status(400).json({ success: false, message: "Email already exists" });
        }

        const HashPassword = await bcrypt.hash(password, 10);

        const user = await UserModel.create({
            username,
            email: normalizedEmail,
            password: HashPassword,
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
        console.log("Error", error);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

const login = async (req: Request, res: Response) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ success: false, message: "All fields are required" });
        }

        if (username.length < 7) {
            return res.status(400).json({ success: false, message: GENERIC_LOGIN_ERROR });
        }

        const user = await UserModel.findOne({ username });
        if (!user) {
            return res.status(401).json({ success: false, message: GENERIC_LOGIN_ERROR });
        }

        const MatchPassword = await bcrypt.compare(password, user.password);
        if (!MatchPassword) {
            return res.status(401).json({ success: false, message: GENERIC_LOGIN_ERROR });
        }

        const token = Jwt.sign(
            {
                id: user._id,
                role: user.role,
            },
            process.env.JWT_TOKEN!,
            { expiresIn: "7d" }
        );

        // Cookie-only auth — do not return the JWT in the response body
        res.cookie("token", token, authCookieOptions);

        return res.status(200).json({
            success: true,
            message: "Login successful",
            user: {
                _id: user._id,
                username: user.username,
                email: user.email,
                role: user.role,
                isProfileCompleted: user.isProfileCompleted,
            },
        });
    } catch (error) {
        console.log("Error", error);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

const logout = async (req: Request, res: Response) => {
    try {
        res.clearCookie("token", clearAuthCookieOptions);
        return res.status(200).json({ success: true, message: "Logout successful" });
    } catch (error) {
        console.log("Error", error);
        return res.status(500).json({ success: false, message: "Internal Server Error" });
    }
};

const ProfileCompleted = async (req: AuthRequest, res: Response) => {
    try {
        const {
            username,
            fullname,
            phone,
            gender,
            role,
            location,
            domain,
            bio,
            jobTitle,
            experienceYears,
            skills,
            education,
            workPreference,
            availability,
            linkedinUrl,
            portfolioUrl,
            companyName,
        } = req.body;

        if (!req.user?._id) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }

        if (!fullname || !phone || !location || !domain || !bio || !role || !jobTitle || !skills) {
            return res.status(400).json({
                success: false,
                message: "Please fill all required profile fields",
            });
        }

        if (typeof bio === "string" && bio.trim().length < 100) {
            return res.status(400).json({
                success: false,
                message: "Bio must be at least 100 characters",
            });
        }

        if (role === "employer" && !String(companyName || "").trim()) {
            return res.status(400).json({
                success: false,
                message: "Company name is required for employer profiles",
            });
        }

        const user = await UserModel.findByIdAndUpdate(
            req.user._id,
            {
                username,
                fullname,
                phone,
                gender,
                role,
                location,
                domain,
                bio,
                jobTitle,
                experienceYears,
                skills,
                education,
                workPreference,
                availability,
                linkedinUrl,
                portfolioUrl,
                companyName,
                isProfileCompleted: true,
            },
            { new: true }
        ).select("-password");

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        return res.status(200).json({
            success: true,
            message: "Profile completed successfully",
            user,
        });
    } catch (error) {
        console.error("ProfileCompleted Error:", error);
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

        return res.status(200).json({
            success: true,
            user,
        });
    } catch (error) {
        console.error("Get profile error:", error);
        return res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export {
    register,
    login,
    logout,
    ProfileCompleted,
    profileData,
};
