import Jwt from "jsonwebtoken";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import app from "../src/app";
import ConnectDatabase from "../src/config/database";
import UserModel from "../src/models/UserModel";

const sign = (id: unknown, options: Jwt.SignOptions = {}, secret = process.env.JWT_TOKEN!) =>
    Jwt.sign({ id, role: "jobseeker" }, secret, { expiresIn: "7d", ...options });

const getProfile = (token?: string) => {
    const req = request(app).get("/api/auth/profile");
    return token === undefined ? req : req.set("Cookie", `token=${token}`);
};

let userId: string;

beforeAll(async () => {
    await ConnectDatabase();
    const user = await UserModel.create({
        username: "sessionuser",
        email: "session@example.com",
        password: "not a real hash",
    });
    userId = user.id;
});
afterEach(() => {
    vi.restoreAllMocks();
});
afterAll(async () => {
    await mongoose.disconnect();
});

describe("a session that is not valid gets 401", () => {
    it.each([
        ["no token", () => undefined],
        ["a malformed token", () => "nonsense"],
        ["a token signed with another secret", () => sign(userId, {}, "another-secret")],
        ["an expired token", () => sign(userId, { expiresIn: -1 })],
        ["a deleted user", () => sign(new mongoose.Types.ObjectId())],
    ])("%s", async (_name, token) => {
        expect((await getProfile(token())).status).toBe(401);
    });

    it("a token from before a password change", async () => {
        const token = sign(userId);
        await UserModel.updateOne({ _id: userId }, { passwordChangedAt: new Date(Date.now() + 60_000) });
        expect((await getProfile(token)).status).toBe(401);
        await UserModel.updateOne({ _id: userId }, { $unset: { passwordChangedAt: 1 } });
    });
});

describe("a database error is not a sign-out", () => {
    it("answers 503, keeps the cookie, and works again afterwards", async () => {
        const token = sign(userId);
        expect((await getProfile(token)).status).toBe(200);

        const logged = vi.spyOn(console, "error").mockImplementation(() => {});
        const outage = new Error("connection to 10.1.2.3:27017 closed");
        const broken = vi.spyOn(UserModel, "findById").mockReturnValue({
            select: () => Promise.reject(outage),
        } as unknown as ReturnType<typeof UserModel.findById>);

        const res = await getProfile(token);
        expect(res.status).toBe(503);
        expect(res.headers["set-cookie"]).toBeUndefined();
        expect(res.text).not.toContain("27017"); // details go to the log, not to the client
        expect(logged).toHaveBeenCalledWith(expect.any(String), outage);

        broken.mockRestore();
        expect((await getProfile(token)).status).toBe(200);
    });
});
