import dns from "node:dns";
dns.setServers(["8.8.8.8", "1.1.1.1"]);

import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import ConnectDatabase from "./config/database";
import UserRouter from "./routes/UserRoute";
import JobRouter from "./routes/JobRoute";
import ApplicationRouter from "./routes/ApplicationRoute";

dotenv.config();

const app = express();

const allowedOrigins = [
    ...(process.env.CLIENT_URL || "http://localhost:5173")
        .split(",")
        .map((origin) => origin.trim())
        .filter(Boolean),
    // Auto-allow this Vercel deployment URL when present
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "",
].filter(Boolean);

app.use(
    cors({
        origin(origin, callback) {
            // Allow same-origin / non-browser / local tooling with no Origin header
            if (
                !origin ||
                allowedOrigins.includes(origin) ||
                origin.endsWith(".vercel.app")
            ) {
                callback(null, true);
                return;
            }
            // Reject without throwing — a thrown Error can surface as a 500 on preflight
            callback(null, false);
        },
        credentials: true,
    })
);
app.use(express.json());
app.use(cookieParser());

void ConnectDatabase();

app.get("/api/health", (_req, res) => {
    res.status(200).json({ success: true, message: "DevHunt API is healthy" });
});

app.use("/api/auth", UserRouter);
app.use("/api/job", JobRouter);
app.use("/api/application", ApplicationRouter);

export default app;
