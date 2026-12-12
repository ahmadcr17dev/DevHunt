import dns from "node:dns";
import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

type MongooseCache = {
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
};

declare global {
    var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache || { conn: null, promise: null };
global.mongooseCache = cached;

/** Public resolvers used when the host's DNS can't resolve mongodb+srv records. */
const FALLBACK_DNS = (process.env.DNS_SERVERS || "8.8.8.8,1.1.1.1")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);

let usingFallbackDns = false;
const useFallbackDns = () => {
    if (usingFallbackDns) return false;
    dns.setServers(FALLBACK_DNS);
    usingFallbackDns = true;
    console.warn(`DNS: switched to fallback resolvers ${FALLBACK_DNS.join(", ")}`);
    return true;
};

// DNS_SERVERS set explicitly: use it from the start
if (process.env.DNS_SERVERS) useFallbackDns();

/** querySrv / ENOTFOUND style failures that a different resolver can fix */
const isDnsError = (err: unknown) => {
    const e = err as { code?: string; syscall?: string; message?: string };
    if (e?.syscall === "querySrv" || e?.syscall === "queryTxt") return true;
    return (
        ["ECONNREFUSED", "ETIMEOUT", "ENOTFOUND", "ESERVFAIL", "EREFUSED"].includes(e?.code || "") &&
        /query(Srv|Txt)|_mongodb\._tcp/.test(e?.message || "")
    );
};

const connectOnce = (uri: string) =>
    mongoose.connect(uri, { serverSelectionTimeoutMS: 8000 });

export const isDatabaseConnected = () => mongoose.connection.readyState === 1;

const ConnectDatabase = async () => {
    const uri = process.env.MONGO_URI;
    if (!uri) {
        console.error("Error: MONGO_URI is not defined");
        return;
    }

    if (cached.conn && isDatabaseConnected()) {
        return cached.conn;
    }

    if (!cached.promise) {
        cached.promise = connectOnce(uri)
            .catch(async (err) => {
                // e.g. "querySrv ECONNREFUSED _mongodb._tcp.cluster..." — retry with public DNS
                if (isDnsError(err) && useFallbackDns()) {
                    return connectOnce(uri);
                }
                throw err;
            })
            .then((connection) => {
                console.log(`MongoDB Connect: ${connection.connection.host}`);
                return connection;
            });
    }

    try {
        cached.conn = await cached.promise;
        return cached.conn;
    } catch (error) {
        cached.promise = null;
        console.error("MongoDB connection error:", error);
    }
};

export default ConnectDatabase;
