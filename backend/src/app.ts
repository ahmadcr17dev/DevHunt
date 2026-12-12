import dns from "node:dns";
import express, { NextFunction, Request, Response } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import ConnectDatabase from "./config/database";
import UserRouter from "./routes/UserRoute";
import JobRouter from "./routes/JobRoute";
import ApplicationRouter from "./routes/ApplicationRoute";
import NotificationRouter from "./routes/NotificationRoute";
import RateLimit from "./middlewares/RateLimit";

dotenv.config();

// Optional: some local networks fail to resolve mongodb+srv records.
// Set DNS_SERVERS=8.8.8.8,1.1.1.1 in .env to override DNS for this process.
if (process.env.DNS_SERVERS) {
    dns.setServers(
        process.env.DNS_SERVERS.split(",").map((s) => s.trim()).filter(Boolean)
    );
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

void ConnectDatabase();

app.get("/api/health", (_req, res) => {
    res.status(200).json({ success: true, message: "DevHunt API is healthy" });
});

const authLimiter = RateLimit({ windowMs: 15 * 60 * 1000, max: 10 });
app.use("/api/auth/login", authLimiter);
app.use("/api/auth/register", authLimiter);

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
