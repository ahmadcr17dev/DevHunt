// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from "axios";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import ProtectedRoute from "../components/ProtectedRoute";
import { API } from "../config/api";
import { AuthProvider, useAuth } from "./AuthContext";
import { ToastProvider } from "./ToastProvider";

// The real one draws on a canvas, which jsdom does not have
vi.mock("../components/LoaderAnimation", () => ({ default: () => null }));

/** What the fake server does next: an HTTP status, or no answer at all. */
type Reply = number | "offline";
let reply: Reply;
let profileCalls: number;

const realAdapter = axios.defaults.adapter;

beforeEach(() => {
  vi.useFakeTimers();
  profileCalls = 0;
  axios.defaults.adapter = async (config: InternalAxiosRequestConfig) => {
    if (config.url === API.profile) profileCalls += 1;
    // Signing out works whatever state the profile call is in
    const status = config.url === API.logout ? 200 : reply;
    if (status === "offline") throw new AxiosError("Network Error", AxiosError.ERR_NETWORK, config);
    const response: AxiosResponse = {
      status,
      statusText: "",
      headers: {},
      config,
      data: { user: { _id: "1", username: "sessionuser", role: "jobseeker", isProfileCompleted: true } },
    };
    if (status >= 400) throw new AxiosError("Request failed", undefined, config, {}, response);
    return response;
  };
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  axios.defaults.adapter = realAdapter;
});

const Private = () => {
  const { logout } = useAuth();
  return (
    <>
      <p>private page</p>
      <button onClick={() => void logout()}>Sign out</button>
      <button onClick={() => void axios.get(API.notifications).catch(() => {})}>Load more</button>
    </>
  );
};

const openPrivatePage = () =>
  render(
    <ToastProvider>
      <AuthProvider>
        <MemoryRouter initialEntries={["/private"]}>
          <Routes>
            <Route element={<ProtectedRoute />}>
              <Route path="/private" element={<Private />} />
            </Route>
            <Route path="/login" element={<p>login page</p>} />
          </Routes>
        </MemoryRouter>
      </AuthProvider>
    </ToastProvider>
  );

const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const click = async (name: string) => {
  fireEvent.click(screen.getByRole("button", { name }));
  await wait(0);
};

it("sends a visitor without a session to login at once", async () => {
  reply = 401;
  openPrivatePage();
  await wait(0);
  expect(screen.getByText("login page")).toBeTruthy();
  expect(profileCalls).toBe(1);
});

it.each<Reply>([503, 500, "offline"])("shows a retry screen instead of login when the reply is %s", async (failure) => {
  reply = failure;
  openPrivatePage();
  await wait(0);
  expect(screen.queryByText("login page")).toBeNull();
  await wait(10_000);
  expect(screen.queryByText("login page")).toBeNull();
  expect(screen.getByRole("alert").textContent).toContain("We can't reach DevHunt");
  expect(profileCalls).toBe(3);

  reply = 200;
  await click("Try again");
  expect(screen.getByText("private page")).toBeTruthy();
});

it("recovers from a short outage without showing the retry screen", async () => {
  reply = 503;
  openPrivatePage();
  await wait(0);
  reply = 200;
  await wait(1_000);
  expect(screen.getByText("private page")).toBeTruthy();
});

it("goes to login when a retry finds that the session has ended", async () => {
  reply = 503;
  openPrivatePage();
  await wait(10_000);
  reply = 401;
  await click("Try again");
  expect(screen.getByText("login page")).toBeTruthy();
});

it("stays signed in when a later request gets 503, but not when it gets 401", async () => {
  reply = 200;
  openPrivatePage();
  await wait(0);
  reply = 503;
  await click("Load more");
  expect(screen.getByText("private page")).toBeTruthy();
  reply = 401;
  await click("Load more");
  expect(screen.getByText("login page")).toBeTruthy();
});

it("goes to login after signing out", async () => {
  reply = 200;
  openPrivatePage();
  await wait(0);
  await click("Sign out");
  expect(screen.getByText("login page")).toBeTruthy();
});
