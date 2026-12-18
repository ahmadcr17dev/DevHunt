import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import ConnectDatabase, { isDatabaseConnected } from "./config/database";
import UserRouter from "./routes/UserRoute";
import JobRouter from "./routes/JobRoute";
import ApplicationRouter from "./routes/ApplicationRoute";
import NotificationRouter from "./routes/NotificationRoute";
import RateLimit from "./middlewares/RateLimit";

dotenv.config();

for (const key of ["MONGO_URI", "JWT_TOKEN"]) {
    if (!process.env[key]) console.error(`Config error: ${key} is not set — login and data requests will fail.`);
}

const app = express();

// Vercel / reverse proxies: needed so req.ip is the real client for rate limiting.
app.set("trust proxy", 1);

const allowedOrigins = [
    ...(process.env.CLIENT_URL || "http://localhost:5173")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
].filter(Boolean);

// Optional: allow this project's own Vercel preview deployments,
// e.g. VERCEL_PREVIEW_PREFIX=devhunt matches https://devhunt-*.vercel.app
const previewPrefix = process.env.VERCEL_PREVIEW_PREFIX?.trim();
const isAllowedPreview = (origin: string) =>
    !!previewPrefix &&
    new RegExp(`^https://${previewPrefix.replace(/[^a-z0-9-]/gi, "")}-[a-z0-9-]+\\.vercel\\.app$`, "i").test(origin);

app.use(helmet());
app.use(
    cors({
        origin(origin, callback) {
            // Same-origin / non-browser requests carry no Origin header
            if (!origin || allowedOrigins.includes(origin) || isAllowedPreview(origin)) {
                callback(null, true);
                return;
            }
            callback(null, false);
        },
        credentials: true,
    })
);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());

// Start connecting as soon as the function boots (serverless cold start)
void ConnectDatabase();

app.get("/api/health", async (_req, res) => {
    await ConnectDatabase();
    const database = isDatabaseConnected() ? "connected" : "disconnected";
    res.status(database === "connected" ? 200 : 503).json({
        success: database === "connected",
        message: database === "connected" ? "DevHunt API is healthy" : "Database is not reachable",
        database,
        config: {
            MONGO_URI: Boolean(process.env.MONGO_URI),
            JWT_TOKEN: Boolean(process.env.JWT_TOKEN),
        },
    });
});

// Every other API route needs the database: wait for it instead of failing on a cold start
app.use("/api", async (_req, res, next) => {
    if (!isDatabaseConnected()) await ConnectDatabase();
    if (!isDatabaseConnected()) {
        return res.status(503).json({
            success: false,
            message: "Service temporarily unavailable. Please try again in a moment.",
        });
    }
    next();
});

const authLimiter = RateLimit({ windowMs: 15 * 60 * 1000, max: 10 });
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);
// Both check the current password, so they need the same brake against guessing
app.use("/api/auth/password", authLimiter);
app.use("/api/auth/account", authLimiter);

app.use("/api/auth", UserRouter);
app.use("/api/job", JobRouter);
app.use("/api/application", ApplicationRouter);
app.use("/api/notifications", NotificationRouter);

app.use("/api", (_req, res) => {
    res.status(404).json({ success: false, message: "Route not found" });
});

// Last-resort error handler (e.g. malformed JSON bodies)
// eslint-disable-next-line @typescript-eslint/no-unused-vars
app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    const status = (err as { status?: number })?.status;
    if (status && status >= 400 && status < 500) {
        return res.status(status).json({ success: false, message: "Bad request" });
    }
    console.error("Unhandled error:", err);
    res.status(500).json({ success: false, message: "Internal Server Error" });
});

export default app;
