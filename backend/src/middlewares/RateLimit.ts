import { createHash } from "node:crypto";
import { Request, Response, NextFunction } from "express";
import RateLimitModel from "../models/RateLimitModel";
import { ServiceUnavailableError } from "../utils/errors";
import { isDuplicateKeyError } from "../utils/sanitize";

interface RateLimitOptions {
    /** Identifies the action. Part of the counter key, so the spelling of the URL never matters. */
    name: string;
    windowMs: number;
    max: number;
    /** Who is being limited. Defaults to the client address; undefined skips the limit. */
    key?: (req: Request) => string | undefined;
    /** Let requests through when the counters cannot be written. Not for anything that checks a password. */
    failOpen?: boolean;
}

interface Hit {
    id: string;
    count: number;
    resetAt: Date;
}

/** Hashed so that addresses and usernames are not stored, and long input cannot make a long key. */
const counterId = (name: string, subject: string) =>
    `${name}:${createHash("sha256").update(subject).digest("hex")}`;

/** Add one to the counter, or start a new window if the last one has passed, in a single atomic step. */
const countHit = async (id: string, windowMs: number): Promise<Hit> => {
    const now = Date.now();
    const windowIsOpen = { $gt: ["$resetAt", new Date(now)] };
    const write = () =>
        RateLimitModel.findOneAndUpdate(
            { _id: id },
            [
                {
                    $set: {
                        count: { $cond: [windowIsOpen, { $add: ["$count", 1] }, 1] },
                        resetAt: { $cond: [windowIsOpen, "$resetAt", new Date(now + windowMs)] },
                    },
                },
            ],
            { upsert: true, returnDocument: "after", updatePipeline: true }
        )
            .lean()
            .orFail();

    const counter = await write().catch((error) => {
        // Two first requests can race to create the same counter; it exists by now
        if (isDuplicateKeyError(error)) return write();
        throw error;
    });
    return { id, count: counter.count, resetAt: counter.resetAt };
};

/**
 * Take back everything this request was counted for. Login calls it on success, so only
 * failures use up the limit. Counting first and refunding later means that parallel
 * guesses cannot all pass before the first one is counted.
 */
export const refundRateLimits = async (res: Response) => {
    const hits: Hit[] = res.locals.rateLimitHits ?? [];
    res.locals.rateLimitHits = [];
    try {
        await Promise.all(
            hits.map(({ id, resetAt }) =>
                RateLimitModel.updateOne({ _id: id, resetAt, count: { $gt: 0 } }, { $inc: { count: -1 } })
            )
        );
    } catch (error) {
        console.error("Rate limit refund error:", error);
    }
};

/** Fixed-window rate limiter. Counters live in MongoDB, so all server instances share them. */
const RateLimit =
    ({ name, windowMs, max, key = (req) => req.ip ?? "unknown", failOpen = false }: RateLimitOptions) =>
    async (req: Request, res: Response, next: NextFunction) => {
        const subject = key(req);
        if (!subject) return next();

        let hit: Hit;
        try {
            hit = await countHit(counterId(name, subject), windowMs);
        } catch (error) {
            if (!failOpen) return next(new ServiceUnavailableError(error));
            console.error(`Rate limit error (${name}):`, error);
            return next();
        }
        res.locals.rateLimitHits = [...(res.locals.rateLimitHits ?? []), hit];

        if (hit.count > max) {
            // A refused request does nothing, so it should not use up any limit
            await refundRateLimits(res);
            res.setHeader("Retry-After", Math.max(1, Math.ceil((hit.resetAt.getTime() - Date.now()) / 1000)));
            return res.status(429).json({
                success: false,
                message: "Too many attempts. Please try again later.",
            });
        }
        next();
    };

export default RateLimit;
