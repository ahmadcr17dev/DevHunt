import { Request } from "express";
import RateLimit from "./RateLimit";
import { AuthRequest } from "./AuthMiddleware";
import { asString } from "../utils/sanitize";

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

/** For routes behind Protect */
const signedInUser = (req: Request) => (req as AuthRequest).user?._id;

// Login counts failures only: the controller refunds correct logins, so people who
// share an office or university address do not lock each other out.
export const loginAddressLimit = RateLimit({ name: "login-address", windowMs: 15 * MINUTE, max: 10 });
/** Stops guessing at one account from many addresses. Unknown usernames count too, so it reveals nothing. */
export const loginAccountLimit = RateLimit({
    name: "login-account",
    windowMs: 15 * MINUTE,
    max: 10,
    key: (req) => asString(req.body?.username)?.toLowerCase(),
});

export const registerLimit = RateLimit({ name: "register", windowMs: 15 * MINUTE, max: 10 });

// Both check the current password, so they need the same brake against guessing
export const changePasswordLimit = RateLimit({ name: "change-password", windowMs: 15 * MINUTE, max: 10 });
export const deleteAccountLimit = RateLimit({ name: "delete-account", windowMs: 15 * MINUTE, max: 10 });

// Against spam and scraping: well above what a person needs
export const createJobLimit = RateLimit({
    name: "create-job",
    windowMs: HOUR,
    max: 30,
    key: signedInUser,
    failOpen: true,
});
export const applyLimit = RateLimit({ name: "apply", windowMs: HOUR, max: 60, key: signedInUser, failOpen: true });
export const searchLimit = RateLimit({ name: "search", windowMs: MINUTE, max: 300, failOpen: true });
