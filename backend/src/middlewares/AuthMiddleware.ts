import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import UserModel from "../models/UserModel";
import { ServiceUnavailableError } from "../utils/errors";

export interface AuthRequest extends Request {
    user?: { _id: string; role: string };
}

// The frontend signs the user out on 401, so it must only ever mean "this session is not valid".
const Protect = async (req: AuthRequest, res: Response, next: NextFunction) => {
    const token = req.cookies?.token;
    if (!token) {
        return res.status(401).json({ success: false, message: "Unauthorized. No token provided." });
    }

    let decoded: { id: string; role: string; iat?: number };
    try {
        decoded = jwt.verify(token, process.env.JWT_TOKEN!) as typeof decoded;
    } catch {
        return res.status(401).json({ success: false, message: "Invalid or expired token." });
    }

    try {
        const user = await UserModel.findById(decoded.id).select("_id role +passwordChangedAt");

        if (!user) {
            return res.status(401).json({ success: false, message: "User not found." });
        }

        // A password change signs out every session issued before it
        if (user.passwordChangedAt && (decoded.iat ?? 0) * 1000 < user.passwordChangedAt.getTime()) {
            return res.status(401).json({ success: false, message: "Session expired. Please sign in again." });
        }

        // Role always comes from the database, never from the token alone
        req.user = { _id: user._id.toString(), role: user.role };
        next();
    } catch (error) {
        next(new ServiceUnavailableError(error));
    }
};

const EmployerOnly = (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.user?.role !== "employer") {
        return res.status(403).json({ success: false, message: "Access denied. Employers only." });
    }
    next();
};

const JobSeekerOnly = (req: AuthRequest, res: Response, next: NextFunction) => {
    if (req.user?.role !== "jobseeker") {
        return res.status(403).json({ success: false, message: "Access denied. Job seekers only." });
    }
    next();
};

export { Protect, EmployerOnly, JobSeekerOnly };
