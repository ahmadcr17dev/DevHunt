import { Request, Response, NextFunction } from "express";

/**
 * Small in-memory fixed-window rate limiter.
 * On Vercel each serverless instance keeps its own counters, so this is a
 * best-effort brake against brute force rather than a hard global limit.
 */
const RateLimit = ({ windowMs, max }: { windowMs: number; max: number }) => {
    const hits = new Map<string, { count: number; resetAt: number }>();

    return (req: Request, res: Response, next: NextFunction) => {
        const now = Date.now();
        const key = `${req.ip}:${req.baseUrl}${req.path}`;
        const entry = hits.get(key);

        if (!entry || entry.resetAt <= now) {
            hits.set(key, { count: 1, resetAt: now + windowMs });
            if (hits.size > 10_000) {
                for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
            }
            return next();
        }

        entry.count += 1;
        if (entry.count > max) {
            res.setHeader("Retry-After", Math.ceil((entry.resetAt - now) / 1000));
            return res.status(429).json({
                success: false,
                message: "Too many attempts. Please try again later.",
            });
        }
        next();
    };
};

export default RateLimit;
