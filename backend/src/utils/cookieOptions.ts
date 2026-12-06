import type { CookieOptions } from "express";

/** Production / Vercel — Secure cookies required for HTTPS */
const isProd =
  process.env.NODE_ENV === "production" || process.env.VERCEL === "1";

/**
 * Same-origin Vercel rewrites (`/api` → serverless Express): use `lax`.
 * Cross-site API (separate frontend/API hosts): set COOKIE_SAMESITE=none
 * (Secure is forced when sameSite is none).
 */
const rawSameSite = (process.env.COOKIE_SAMESITE || "lax").toLowerCase();
const sameSite: CookieOptions["sameSite"] =
  rawSameSite === "none" || rawSameSite === "strict" || rawSameSite === "lax"
    ? (rawSameSite as CookieOptions["sameSite"])
    : "lax";

const secure = sameSite === "none" ? true : isProd;

const baseCookie: CookieOptions = {
  httpOnly: true,
  sameSite,
  secure,
  path: "/",
};

export const authCookieOptions: CookieOptions = {
  ...baseCookie,
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

export const clearAuthCookieOptions: CookieOptions = {
  ...baseCookie,
};
