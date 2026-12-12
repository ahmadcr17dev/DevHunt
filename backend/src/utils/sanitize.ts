import mongoose from "mongoose";

/** Copy only the allowed keys from an untrusted object. */
export const pick = <K extends string>(
    source: unknown,
    keys: readonly K[]
): Partial<Record<K, unknown>> => {
    const out: Partial<Record<K, unknown>> = {};
    if (!source || typeof source !== "object") return out;
    const obj = source as Record<string, unknown>;
    for (const key of keys) {
        if (Object.prototype.hasOwnProperty.call(obj, key) && obj[key] !== undefined) {
            out[key] = obj[key];
        }
    }
    return out;
};

/** Escape user input so it is matched literally inside a RegExp. */
export const escapeRegex = (value: string): string =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Return the trimmed value if it is a string, otherwise undefined. Rejects query operators like {"$ne": ""}. */
export const asString = (value: unknown): string | undefined =>
    typeof value === "string" ? value.trim() : undefined;

/** First value of a route param or query value (Express 5 may give arrays). */
export const firstString = (value: unknown): string => {
    if (Array.isArray(value)) return typeof value[0] === "string" ? value[0] : "";
    return typeof value === "string" ? value : "";
};

export const isObjectId = (value: string): boolean => mongoose.Types.ObjectId.isValid(value);

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export const isDuplicateKeyError = (err: unknown): err is { code: number; keyPattern?: Record<string, unknown> } =>
    !!err && typeof err === "object" && "code" in err && (err as { code?: number }).code === 11000;
