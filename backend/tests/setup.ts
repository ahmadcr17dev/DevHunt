import { randomUUID } from "node:crypto";
import { inject } from "vitest";

// Runs before the app is imported. dotenv never overrides variables that are
// already set, so the real values in backend/.env are not used.
const uri = new URL(inject("mongoUri"));
if (uri.hostname !== "127.0.0.1") throw new Error("Tests must only run against a local throwaway database");
uri.pathname = `/test-${randomUUID()}`; // each test file gets its own database

process.env.MONGO_URI = uri.toString();
process.env.JWT_TOKEN = "test-secret-that-is-only-used-by-the-tests";
