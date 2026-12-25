import mongoose, { Schema } from "mongoose";

interface IRateLimit {
    /** "<limiter name>:<hash of the address, user or account>" */
    _id: string;
    count: number;
    resetAt: Date;
}

const RateLimitSchema = new Schema<IRateLimit>(
    {
        _id: { type: String, required: true },
        count: { type: Number, required: true },
        // MongoDB deletes each counter once its window has passed
        resetAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
    },
    { versionKey: false }
);

export default mongoose.model<IRateLimit>("RateLimit", RateLimitSchema);
