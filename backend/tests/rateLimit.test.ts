import { spawn, type ChildProcess } from "node:child_process";
import { createServer, type AddressInfo } from "node:net";
import path from "node:path";
import mongoose from "mongoose";
import request from "supertest";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import app from "../src/app";
import ConnectDatabase from "../src/config/database";

const PASSWORD = "correct horse battery";
const LOGIN = "/api/auth/login";
const LOGIN_VARIANTS = ["/api/auth/login", "/api/auth/Login", "/api/auth/lOgin", "/API/AUTH/LOGIN", "/api/auth/login/"];

let ipCounter = 0;
/** A client address no other test has used. */
const newIp = () => `10.0.${Math.floor(++ipCounter / 250)}.${(ipCounter % 250) + 1}`;

let nameCounter = 0;
const newUsername = () => `user${String(++nameCounter).padStart(6, "0")}`;

/** The app trusts one proxy, so X-Forwarded-For sets the client address, as it does on Vercel. */
const login = (ip: string, username: string, password: string, url = LOGIN) =>
    request(app).post(url).set("X-Forwarded-For", ip).send({ username, password });

const createUser = async (role: "jobseeker" | "employer" = "jobseeker") => {
    const username = newUsername();
    const res = await request(app)
        .post("/api/auth/register")
        .set("X-Forwarded-For", newIp())
        .send({ username, email: `${username}@example.com`, password: PASSWORD, role });
    expect(res.status).toBe(201);
    return username;
};

const signIn = async (role: "jobseeker" | "employer") => {
    const res = await login(newIp(), await createUser(role), PASSWORD);
    expect(res.status).toBe(200);
    return res.headers["set-cookie"][0].split(";")[0];
};

/** Status codes of `times` requests, sent one after another. */
const repeat = async (times: number, send: (i: number) => request.Test) => {
    const statuses: number[] = [];
    for (let i = 0; i < times; i++) statuses.push((await send(i)).status);
    return statuses;
};
const all = (status: number, times: number) => Array(times).fill(status);

const counters = () => mongoose.connection.collection("ratelimits");

beforeAll(async () => {
    await ConnectDatabase();
});
beforeEach(async () => {
    await counters().deleteMany({});
});
afterEach(() => {
    vi.restoreAllMocks();
});
afterAll(async () => {
    await mongoose.disconnect();
});

describe("failed logins from one address", () => {
    it("refuses the 11th for every spelling of the URL", async () => {
        const ip = newIp();
        const failures = await repeat(10, (i) =>
            login(ip, newUsername(), "wrong password", LOGIN_VARIANTS[i % LOGIN_VARIANTS.length])
        );
        expect(failures).toEqual(all(401, 10));

        for (const url of LOGIN_VARIANTS) {
            const res = await login(ip, newUsername(), "wrong password", url);
            expect(res.status, url).toBe(429);
            expect(Number(res.headers["retry-after"])).toBeGreaterThan(0);
            expect(Number(res.headers["retry-after"])).toBeLessThanOrEqual(15 * 60);
        }
        expect((await login(newIp(), newUsername(), "wrong password")).status).toBe(401);
    });

    it("lets exactly 10 through when 30 arrive at once", async () => {
        const ip = newIp();
        const responses = await Promise.all(
            Array.from({ length: 30 }, () => login(ip, newUsername(), "wrong password"))
        );
        expect(responses.filter((r) => r.status === 401)).toHaveLength(10);
        expect(responses.filter((r) => r.status === 429)).toHaveLength(20);
    });

    it("allows attempts again once the window has passed", async () => {
        const ip = newIp();
        await repeat(10, () => login(ip, newUsername(), "wrong password"));
        expect((await login(ip, newUsername(), "wrong password")).status).toBe(429);

        await counters().updateMany({}, { $set: { resetAt: new Date(Date.now() - 1) } });
        expect(await repeat(10, () => login(ip, newUsername(), "wrong password"))).toEqual(all(401, 10));
        expect((await login(ip, newUsername(), "wrong password")).status).toBe(429);
    });
});

describe("failed logins against one account", () => {
    it("locks the account after 10 failures from 10 addresses", async () => {
        const target = await createUser();
        const failures = await repeat(10, (i) =>
            login(newIp(), i % 2 ? target.toUpperCase() : target, "wrong password")
        );
        expect(failures).toEqual(all(401, 10));

        const ip = newIp();
        expect((await login(ip, target, "wrong password")).status).toBe(429);
        expect((await login(ip, target, PASSWORD)).status).toBe(429);
        expect((await login(ip, await createUser(), PASSWORD)).status).toBe(200);
    });

    it("treats unknown usernames the same, so the limit does not reveal accounts", async () => {
        const unknown = newUsername();
        expect(await repeat(10, () => login(newIp(), unknown, "wrong password"))).toEqual(all(401, 10));
        expect((await login(newIp(), unknown, "wrong password")).status).toBe(429);
    });

    it("does not charge an address for attempts on an account that is already locked", async () => {
        const target = await createUser();
        await repeat(10, () => login(newIp(), target, "wrong password"));

        const ip = newIp();
        expect(await repeat(12, () => login(ip, target, "wrong password"))).toEqual(all(429, 12));
        expect((await login(ip, await createUser(), PASSWORD)).status).toBe(200);
    });
});

describe("normal use", () => {
    it("does not count correct logins", async () => {
        const ip = newIp();
        const username = await createUser();
        expect(await repeat(15, () => login(ip, username, PASSWORD))).toEqual(all(200, 15));
    });

    it("keeps earlier failures after a correct login", async () => {
        const ip = newIp();
        const username = await createUser();
        await repeat(9, () => login(ip, username, "wrong password"));
        expect((await login(ip, username, PASSWORD)).status).toBe(200);
        expect((await login(ip, username, "wrong password")).status).toBe(401);
        expect((await login(ip, username, PASSWORD)).status).toBe(429);
    });
});

describe("other limited actions", () => {
    it.each([
        ["post", "/api/auth/register", "/api/auth/REGISTER", 400],
        ["patch", "/api/auth/password", "/api/auth/Password", 401],
        ["delete", "/api/auth/account", "/api/auth/ACCOUNT", 401],
    ] as const)("%s %s allows 10 per address, whatever the case", async (method, url, variant, normal) => {
        const ip = newIp();
        const send = (target: string) => request(app)[method](target).set("X-Forwarded-For", ip).send({});
        expect(await repeat(10, (i) => send(i % 2 ? variant : url))).toEqual(all(normal, 10));
        expect((await send(url)).status).toBe(429);
        expect((await send(variant)).status).toBe(429);
    });

    it("limits job creation per employer, across addresses", async () => {
        const [cookie, otherCookie] = [await signIn("employer"), await signIn("employer")];
        const post = (c: string) =>
            request(app).post("/api/job/createjob").set("X-Forwarded-For", newIp()).set("Cookie", c).send({});
        expect(await repeat(30, () => post(cookie))).toEqual(all(400, 30));
        expect((await post(cookie)).status).toBe(429);
        expect((await post(otherCookie)).status).toBe(400);
    });

    it("limits applications per job seeker, across addresses", async () => {
        const [cookie, otherCookie] = [await signIn("jobseeker"), await signIn("jobseeker")];
        const apply = (c: string) =>
            request(app)
                .post(`/api/application/apply/${new mongoose.Types.ObjectId()}`)
                .set("X-Forwarded-For", newIp())
                .set("Cookie", c)
                .send({});
        expect(await repeat(60, () => apply(cookie))).toEqual(all(404, 60));
        expect((await apply(cookie)).status).toBe(429);
        expect((await apply(otherCookie)).status).toBe(404);
    });

    it("limits public search generously per address", async () => {
        const ip = newIp();
        const search = (from: string) => request(app).get("/api/job/getalljobs").set("X-Forwarded-For", from);
        expect(await repeat(300, () => search(ip))).toEqual(all(200, 300));
        expect((await search(ip)).status).toBe(429);
        expect((await search(newIp())).status).toBe(200);
    });
});

describe("counter storage", () => {
    it("removes old counters with a TTL index", async () => {
        const { default: RateLimitModel } = await import("../src/models/RateLimitModel");
        await RateLimitModel.init();
        const ttl = (await counters().indexes()).find((index) => index.expireAfterSeconds !== undefined);
        expect(ttl).toMatchObject({ key: { resetAt: 1 }, expireAfterSeconds: 0 });
    });

    it("stores neither usernames nor addresses in readable form", async () => {
        const ip = newIp();
        const username = newUsername();
        await login(ip, username, "wrong password");
        const stored = JSON.stringify(await counters().find().toArray());
        expect(stored).toContain("login-account");
        expect(stored).not.toContain(username);
        expect(stored).not.toContain(ip);
    });

    it("refuses logins but keeps search working when counters cannot be written", async () => {
        const { default: RateLimitModel } = await import("../src/models/RateLimitModel");
        const username = await createUser();
        vi.spyOn(console, "error").mockImplementation(() => {});
        vi.spyOn(RateLimitModel, "findOneAndUpdate").mockImplementation(() => {
            throw new Error("storage unavailable");
        });
        expect((await login(newIp(), username, PASSWORD)).status).toBe(503);
        expect((await request(app).get("/api/job/getalljobs").set("X-Forwarded-For", newIp())).status).toBe(200);
    });
});

describe("separate server processes", () => {
    const servers: ChildProcess[] = [];
    afterEach(() => {
        for (const server of servers.splice(0)) server.kill();
    });

    const freePort = () =>
        new Promise<number>((resolve, reject) => {
            const probe = createServer();
            probe.once("error", reject);
            probe.listen(0, () => {
                const { port } = probe.address() as AddressInfo;
                probe.close(() => resolve(port));
            });
        });

    const startServer = async () => {
        const port = await freePort();
        const server = spawn(process.execPath, ["-r", "ts-node/register/transpile-only", "src/server.ts"], {
            cwd: path.resolve(__dirname, ".."),
            env: { ...process.env, PORT: String(port) },
            stdio: "ignore",
        });
        servers.push(server);
        const url = `http://127.0.0.1:${port}`;
        await vi.waitFor(async () => expect((await fetch(`${url}/api/health`)).status).toBe(200), {
            timeout: 20_000,
            interval: 100,
        });
        return { url, server };
    };

    const failLogin = (url: string, ip: string) =>
        request(url).post(LOGIN).set("X-Forwarded-For", ip).send({ username: newUsername(), password: "wrong password" });

    it("share one limit, which survives a restart", async () => {
        const [first, second] = await Promise.all([startServer(), startServer()]);
        const ip = newIp();
        expect(await repeat(10, (i) => failLogin(i % 2 ? first.url : second.url, ip))).toEqual(all(401, 10));
        expect((await failLogin(first.url, ip)).status).toBe(429);
        expect((await failLogin(second.url, ip)).status).toBe(429);

        const stopped = [first, second].map(({ server }) => new Promise((resolve) => server.once("exit", resolve)));
        first.server.kill();
        second.server.kill();
        await Promise.all(stopped);

        const restarted = await startServer();
        expect((await failLogin(restarted.url, ip)).status).toBe(429);
    });
});
