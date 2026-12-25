# DevHunt: Improvement Roadmap

Every actionable finding in [PROJECT_AUDIT_REPORT.md](PROJECT_AUDIT_REPORT.md) is covered by a task below. IDs such as `SEC-02` refer to that report, where the evidence is explained in full.

**Size:** Small = one focused change · Medium = several files or a new module · Large = cross-cutting.
**Priority:** P0 = do before anything else · P1 = essential · P2 = important · P3 = optional polish.
**Done means verified:** a task is complete only when its acceptance criteria have been checked, not when the code is written.

---

## 1. Checklist

**Stage 1: Critical fixes**

- [ ] T1-01 Remove the attacker's access and protect `main` (P0) — *owner only*
- [ ] T1-02 Rotate secrets and delete infected branches (P0) — *owner only*
- [x] T1-03 Fix the rate limiter (P0)
- [ ] T1-04 Update vulnerable dependencies (P0)
- [x] T1-05 Stop treating outages as sign-outs (P1)
- [ ] T1-06 Enforce profile completion on the server (P1)
- [ ] T1-07 Make "remote" searches work (P1)
- [ ] T1-08 Make salary sorting meaningful (P1) — *needs a product decision*
- [ ] T1-09 Fix the wizard's skipped last step (P0)

**Stage 2: Architecture**

- [ ] T2-01 Add a service layer for business rules (P2)
- [ ] T2-02 Create one API client (P1)
- [ ] T2-03 Separate pages from components and split large ones (P2)
- [ ] T2-04 Share one contract between apps (P2)

**Stage 3: Code quality**

- [ ] T3-01 Unify backend helpers and error handling (P2)
- [ ] T3-02 Remove duplicated frontend logic (P2)
- [ ] T3-03 Clean up dead code and naming (P3)

**Stage 4: Backend and database**

- [ ] T4-01 Limit every stored field (P1)
- [ ] T4-02 Replace the status toggle with an explicit status (P1)
- [ ] T4-03 Introduce consistent `/api/v1` routes (P3)
- [ ] T4-04 Paginate lists and correct the job index (P2)
- [ ] T4-05 Make deletions transactional and visible to applicants (P2) — *needs a product decision*
- [ ] T4-06 Correct the user data model (P2) — *needs a product decision*
- [ ] T4-07 Validate configuration at startup (P2)

**Stage 5: Frontend engineering**

- [ ] T5-01 Page titles, share tags and scroll reset (P1)
- [ ] T5-02 Honest error states and fewer requests (P1)
- [ ] T5-03 Replace the heavy loading animation (P2)
- [ ] T5-04 Fix four small job-data defects (P2)

**Stage 6: UI/UX**

- [ ] T6-01 Accessible accent colour and one type scale (P1)
- [ ] T6-02 Give the hero search enough room (P1)
- [ ] T6-03 Use one form style (P2)
- [ ] T6-04 Redesign the profile wizard for each role (P2)
- [ ] T6-05 Merge "Overview" and "Manage jobs" (P2) — *needs a product decision*
- [ ] T6-06 Show company information and correct misleading copy (P2)
- [ ] T6-07 Visual polish (P3)
- [ ] T6-08 Accessibility structure and keyboard support (P1)

**Stage 7: Testing**

- [ ] T7-01 API integration tests (P0)
- [ ] T7-02 Unit tests (P1)
- [ ] T7-03 Component tests (P1)
- [ ] T7-04 End-to-end and accessibility tests (P1)

**Stage 8: Security hardening**

- [ ] T8-01 Password reset and email verification (P1) — *needs an email provider*
- [ ] T8-02 Security headers for the website (P1)
- [ ] T8-03 Revoke sessions at logout (P2)
- [ ] T8-04 Harden usernames, passwords and login timing (P2)
- [ ] T8-05 Validate the return path after login (P2)

**Stage 9: DevOps**

- [ ] T9-01 Complete the CI quality gate (P1)
- [ ] T9-02 Structured logs and error tracking (P2)
- [ ] T9-03 Operations runbook (P2)

**Stage 10: Documentation and portfolio**

- [ ] T10-01 Correct and complete the README (P1)
- [ ] T10-02 Architecture, API and decision records (P2)
- [ ] T10-03 Professional commit and PR practice (P1)

---

## 2. Execution plan

| Milestone                                     | Tasks                                                                | Exit condition                                               |
| --------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------ |
| **M0 Secure the source** (owner)        | T1-01, T1-02                                                         | A genuine merge stays on `main`; all secrets are new       |
| **M1 Safety net and critical defects**  | T7-01, T1-03, T1-04, T1-09, T1-05, T1-06, T1-07, T1-08, T9-01        | Critical flows tested in CI; all P0 defects closed           |
| **M2 Reliable data and API**            | T4-01, T4-02, T4-05, T4-07, T7-02, T2-02, T5-02, T5-04, T8-02, T8-05 | No unbounded fields, no lost updates, honest errors          |
| **M3 Accessible, consistent interface** | T6-01, T6-02, T6-08, T5-01, T5-03, T6-03, T6-04, T7-03, T7-04        | axe reports no serious issues; both journeys pass end to end |
| **M4 Account security and operations**  | T8-01, T8-03, T8-04, T9-02, T9-03                                    | An account can be recovered; a fault can be traced           |
| **M5 Structure**                        | T2-01, T2-03, T2-04, T3-01, T3-02, T4-04, T4-06, T6-05, T6-06        | Rules tested without HTTP; one source for shared values      |
| **M6 Presentation**                     | T10-01, T10-02, T10-03, T3-03, T6-07, T4-03                          | A stranger can run and understand the project                |

T10-03 is a habit: start using it at M1, even though its documentation lands in M6.

**Must wait**

| Task                                     | Wait for     | Reason                                      |
| ---------------------------------------- | ------------ | ------------------------------------------- |
| Any push or deployment                   | T1-01, T1-02 | Otherwise `main` may be replaced again    |
| T2-01, T2-03, T3-01, T4-02, T4-03, T4-05 | T7-01        | Refactoring without tests hides regressions |
|                                          |              |                                             |
|                                          |              |                                             |
| T6-04                                    | T1-09, T6-03 | Fix the defect first, then restyle once     |
| T8-02 (strict policy)                    | T5-03        | `lottie-web` contains `eval`            |
| T4-03                                    | T2-02        | Route changes then touch one client         |

**Independent, can start at any time after M0:** T1-04, T1-09, T5-01, T5-03, T6-01, T6-02, T8-05, T9-03, T10-01.

---

## 3. Priorities

**Essential:** all P0 and P1 tasks. **Optional:** T3-03, T4-03, T6-07.

### Ten tasks with the greatest engineering effect

1. T1-01 Remove the attacker's access
2. T1-02 Rotate secrets
3. T7-01 API integration tests
4. T1-03 Fix the rate limiter
5. T1-09 Fix the wizard
6. T1-04 Update dependencies
7. T9-01 Complete the CI gate
8. T1-05 Stop treating outages as sign-outs
9. T4-01 Limit every stored field
10. T8-01 Password reset and email verification

### Ten improvements with the greatest portfolio effect

1. T10-01 README with screenshots, live link and correct setup
2. T7-01 and T7-04 Visible test suites
3. T9-01 Green CI with tests
4. T10-03 A readable commit history from now on
5. T10-02 Architecture diagram, API reference and decision records
6. T6-01 Accessible colour and type scale
7. T6-04 A polished profile wizard
8. T2-01 A clear service layer
9. T8-01 Complete account lifecycle
10. A short write-up of the repository incident: how it was detected, contained and prevented. Few portfolios can show this, and it is honest

---

## 4. Tasks

### Stage 1: Critical fixes

#### T1-01 Remove the attacker's access and protect `main`

- **Category:** Security · **Priority:** P0 · **Size:** Medium · **Depends on:** nothing · **Findings:** SEC-01
- **Problem:** Eight merge commits on `main` were not created by GitHub and contain malware. Three are confirmed force-push replacements of genuine merges.
- **Evidence:** PRs #6, #10, #12, #14, #16, #19, #21 and #22; report section 5.
- **Why it matters:** Until access is removed, every other fix can be undone and every build can run hostile code.
- **Changes:** Use a device you trust, not the development machine.
  1. GitHub → Settings → Sessions: sign out everywhere. Change the password and enable 2FA.
  2. Delete every personal access token, SSH key, deploy key, OAuth app and GitHub App you do not need. Recreate only what you use.
  3. Review the account security log for force pushes to `main`, especially between 2026-12-18 and 2026-12-21.
  4. Scan the development machine with an offline scanner; consider reinstalling Windows. Review VS Code extensions and global npm packages.
  5. Protect `main`: require a pull request, block force pushes and deletion, allow no bypass.
- **Outcome:** Only you can change `main`, and only through a pull request.
- **Acceptance criteria:** 2FA is on; old credentials are revoked; a test force push to `main` is rejected.
- **Verification:** For two weeks after each merge, run `git fetch` and `git log -1 --format="%h %cn" origin/main`. The committer of a merge made on github.com must be `GitHub`. Any other value means `main` was replaced: do not pull.

#### T1-02 Rotate secrets and delete infected branches

- **Category:** Security · **Priority:** P0 · **Size:** Small · **Depends on:** T1-01 · **Findings:** SEC-01
- **Problem:** The payload could read any secret available on the machine or in a Vercel build. Two local branches still contain it.
- **Evidence:** Branches `Checks` (`08fd349`) and `remove-virus-01` (`2c81b85`).
- **Why it matters:** A stolen `JWT_TOKEN` lets an attacker sign in as anyone; a stolen `MONGO_URI` gives direct access to all data.
- **Changes:**
  1. Create a new Atlas database user, delete the old one, restrict network access and review access history.
  2. Generate a new `JWT_TOKEN` of at least 32 random bytes. All users will need to sign in again.
  3. Update Vercel, review recent deployments and delete any built from an infected commit.
  4. Change passwords that were saved in browsers on the affected machine.
  5. Delete the two branches: `git branch -d Checks remove-virus-01`. Both are already part of `main`, so no work is lost.
  6. Review the two November stashes that sit on infected commits. They hold your own unfinished work in `AuthContext.tsx`, `PostJob.tsx`, `Jobs.tsx` and a few other files. Drop them if they are no longer needed; never use `git stash branch` on them.
- **Outcome:** Anything stolen is useless.
- **Acceptance criteria:** The old database user and old tokens are rejected; no branch tip contains an `init` file.
- **Verification:** Sign in with a pre-rotation cookie and expect 401. Run `git ls-tree -r --name-only <branch>` for each branch.

#### T1-03 Fix the rate limiter

- **Category:** Security · **Priority:** P0 · **Size:** Medium · **Depends on:** T7-01 for regression tests · **Findings:** SEC-02, SEC-11
- **Problem:** Changing letter case in the URL creates a new counter; counters are not shared between instances.
- **Evidence:** `backend/src/middlewares/RateLimit.ts:13`, `backend/src/app.ts:85-90`.
- **Why it matters:** Password guessing is effectively unlimited.
- **Changes:** Give each limiter a fixed name and use it in the key instead of the URL. Store counters in MongoDB with a TTL index, so no new service is needed. For login, also count failures per lower-cased username. Add generous limits to job creation, applications and public search.
- **Outcome:** One limit per action, whatever the URL looks like and whichever instance answers.
- **Acceptance criteria:** The 11th failed login returns 429 for every case variant; a limit survives a server restart; 10 failures from 10 IPs against one account trigger the account limit; normal use is unaffected.
- **Verification:** Integration tests for each criterion.

#### T1-04 Update vulnerable dependencies

- **Category:** Security · **Priority:** P0 · **Size:** Small · **Depends on:** nothing · **Findings:** SEC-04
- **Problem:** `npm audit` reports 26 affected packages, four of them critical.
- **Evidence:** All three `package-lock.json` files.
- **Why it matters:** Known weaknesses are the easiest to exploit.
- **Changes:** Run `npm audit fix` in `backend` and `frontend`. At the root, check whether `@vercel/node` is needed, since `api/index.ts` does not import it; remove it if a preview deployment works without it. Do not use `--force`.
- **Outcome:** No known high or critical issue in production dependencies.
- **Acceptance criteria:** `npm audit --omit=dev --audit-level=high` passes in all three packages, or each exception is documented with a reason.
- **Verification:** Type check, lint, build and a manual pass through login, search, apply and post job.

#### T1-05 Stop treating outages as sign-outs

- **Category:** Reliability · **Priority:** P1 · **Size:** Small · **Depends on:** nothing · **Findings:** BE-08, FE-03
- **Problem:** A database error during authentication returns 401, and the frontend treats any profile failure as "not signed in".
- **Evidence:** `backend/src/middlewares/AuthMiddleware.ts:31-33`, `frontend/src/context/AuthContext.tsx:95-107`.
- **Why it matters:** A short outage signs out every active user.
- **Changes:** In `Protect`, return 401 only for JWT errors and pass other errors to the error handler as 503. In `AuthContext`, clear the user only on 401; otherwise retry, then show "We can't reach DevHunt" with a retry button.
- **Outcome:** Users stay signed in through temporary faults.
- **Acceptance criteria:** A simulated database error returns 503; a 503 on the profile call does not redirect to login.
- **Verification:** Middleware unit test and component test.

#### T1-06 Enforce profile completion on the server

- **Category:** Business logic · **Priority:** P1 · **Size:** Small · **Depends on:** nothing · **Findings:** BE-01
- **Problem:** The rule in the README exists only in the browser.
- **Evidence:** `backend/src/routes/JobRoute.ts:23`, `backend/src/routes/ApplicationRoute.ts:14`; the API accepted both actions.
- **Why it matters:** Employers can publish without a company, and applicants can apply without contact details.
- **Changes:** Load `isProfileCompleted` in `Protect` and add a `CompleteProfileOnly` middleware to create job and apply. Return 403 with code `PROFILE_INCOMPLETE`.
- **Outcome:** The server enforces the documented rule.
- **Acceptance criteria:** Both actions return 403 before completion and 201 after it.
- **Verification:** Integration tests.

#### T1-07 Make "remote" searches work

- **Category:** Functional defect · **Priority:** P1 · **Size:** Small · **Depends on:** nothing · **Findings:** BE-02
- **Problem:** The field says "City or remote" but ignores the work type.
- **Evidence:** `backend/src/controllers/JobController.ts:146-149`.
- **Why it matters:** Remote work is one of the most common searches on an IT job board.
- **Changes:** When the location text equals a work type (remote, hybrid, onsite), also match `jobLocationType`.
- **Outcome:** Typing "remote" lists remote jobs.
- **Acceptance criteria:** A remote job located in Karachi appears for both "remote" and "karachi".
- **Verification:** Integration test.

#### T1-08 Make salary sorting meaningful

- **Category:** Functional defect · **Priority:** P1 · **Size:** Medium · **Depends on:** a product decision · **Findings:** BE-03
- **Problem:** Hourly, monthly and yearly amounts in different currencies are compared as raw numbers.
- **Evidence:** `backend/src/controllers/JobController.ts:122-126`.
- **Why it matters:** The ranking misleads job seekers.
- **Changes (recommended):** Store `annualMaxSalary` (hourly × 2,080, monthly × 12) when a job is saved, and backfill existing jobs. Add a currency filter and offer salary sorting only when a currency is selected. This avoids depending on exchange rates.
- **Outcome:** Sorting compares like with like.
- **Acceptance criteria:** Within one currency, 200 per hour ranks above 120,000 per year; the option is unavailable without a currency.
- **Verification:** Unit test for conversion, integration test for order.

#### T1-09 Fix the wizard's skipped last step

- **Category:** Functional defect · **Priority:** P0 · **Size:** Small · **Depends on:** nothing · **Findings:** FE-01
- **Problem:** "Continue" on step 2 submits the form.
- **Evidence:** `frontend/src/components/ProfileCompleted.tsx:666-688`.
- **Why it matters:** Users cannot edit their bio, LinkedIn or portfolio.
- **Changes:** Give the two buttons different `key` values, and make `handleSubmit` return early unless `step === 3`.
- **Outcome:** Saving happens only from step 3.
- **Acceptance criteria:** No request is sent before "Save profile"; new users see no error when step 3 opens; an edited bio is saved.
- **Verification:** Component test and end-to-end edit-profile test.

### Stage 2: Architecture

#### T2-01 Add a service layer for business rules

- **Category:** Architecture · **Priority:** P2 · **Size:** Large · **Depends on:** T7-01 · **Findings:** BE-11
- **Problem:** Controllers mix HTTP, rules and database access; one controller imports another.
- **Evidence:** `JobController.ts:5`, `ApplicationController.ts:8`.
- **Why it matters:** Rules cannot be tested or reused without HTTP.
- **Changes:** Add `backend/src/services/` with `jobService`, `applicationService`, `accountService` and `notificationService`. Controllers parse input, call one service and send the result. No repository layer; Mongoose models are enough at this size.
- **Outcome:** Business rules live in one testable place.
- **Acceptance criteria:** No controller imports another controller; no service imports Express; all integration tests pass unchanged.
- **Verification:** Existing API tests plus new service unit tests.

#### T2-02 Create one API client

- **Category:** Architecture · **Priority:** P1 · **Size:** Medium · **Depends on:** nothing · **Findings:** FE-04
- **Problem:** 31 calls repeat the same options and error parsing.
- **Evidence:** All `axios.*` calls in `frontend/src`.
- **Why it matters:** One forgotten option breaks authentication for that call.
- **Changes:** Add `frontend/src/api/client.ts` (base URL, credentials, timeout, session interceptor, `getErrorMessage`) and typed functions per area. Components stop importing Axios.
- **Outcome:** One place controls requests.
- **Acceptance criteria:** Axios is imported only inside `src/api`; `withCredentials` appears once.
- **Verification:** Search the code, then run component and end-to-end tests.

#### T2-03 Separate pages from components and split large ones

- **Category:** Architecture · **Priority:** P2 · **Size:** Large · **Depends on:** T7-03, T1-09 · **Findings:** FE-05, FE-16
- **Problem:** Pages and shared parts share one folder; three files are 399 to 697 lines.
- **Evidence:** `ProfileCompleted.tsx`, `JobDetails.tsx`, `JobForm.tsx`.
- **Why it matters:** Size hid the FE-01 defect from review.
- **Changes:** Move routed screens to `src/pages`. Rename `UpdateJobs` to `ManageJobsPage` and `ProfileCompleted` to `ProfileWizardPage`. Split the wizard into three steps, preview and `useProfileForm`; split the job page into header, summary, apply dialog and `useJob`.
- **Outcome:** Files with one clear purpose.
- **Acceptance criteria:** Every routed component is in `pages`; those three files are under about 250 lines each; no visible change.
- **Verification:** Component tests and screenshot comparison.

#### T2-04 Share one contract between apps

- **Category:** Architecture · **Priority:** P2 · **Size:** Medium · **Depends on:** T4-01 · **Findings:** ARCH-01
- **Problem:** Categories, types and limits are maintained twice by hand.
- **Evidence:** `backend/src/constants/categories.ts`, `frontend/src/constants/job.ts`, `maxLength` values in `JobForm.tsx`.
- **Why it matters:** One missed edit makes valid forms fail.
- **Changes:** Create a `shared/` folder of plain TypeScript constants imported by both apps. If the build setup makes that awkward, keep both copies and add a test that fails when they differ.
- **Outcome:** Drift becomes impossible or is caught.
- **Acceptance criteria:** Changing a category in one place updates both apps, or fails a test.
- **Verification:** Both builds and a Vercel preview.

### Stage 3: Code quality

#### T3-01 Unify backend helpers and error handling

- **Category:** Code quality · **Priority:** P2 · **Size:** Medium · **Depends on:** T7-01 · **Findings:** BE-12
- **Problem:** Duplicate helpers and three error styles.
- **Evidence:** `ApplicationController.ts:10-11,75-80`; `UserController.ts:252-263`; `HandleMongooseError` in `JobController.ts:11-23`.
- **Why it matters:** The same failure produces different responses.
- **Changes:** Add an `AppError` class and map errors in the global handler. Express 5 forwards rejected promises, so most `try/catch` blocks can go. Remove `paramId`, use `isDuplicateKeyError` everywhere, and delete redundant `req.user` checks behind `Protect`.
- **Outcome:** One response shape: `{ success, message, code?, errors? }`.
- **Acceptance criteria:** Validation, duplicate, not-found and unexpected errors have the same shape on every route.
- **Verification:** Integration tests per error type.

#### T3-02 Remove duplicated frontend logic

- **Category:** Code quality · **Priority:** P2 · **Size:** Medium · **Depends on:** nothing · **Findings:** FE-06
- **Problem:** Initials, relative time, the user type, delete-job logic and button styles are repeated.
- **Evidence:** `Profile.tsx:27-48,110`, `ProfileCompleted.tsx:173`, `NotificationBell.tsx:24`, `JobsOverview.tsx:50`, `UpdateJobs.tsx:48`.
- **Why it matters:** Copies drift apart.
- **Changes:** Use `initialsOf` and `timeAgo` from `utils/format.ts`; export one `User` type; add `ButtonLink` that shares styles with `Button`; extract `useDeleteJob`.
- **Outcome:** One implementation of each.
- **Acceptance criteria:** No local copies remain; filled buttons and links use the shared components.
- **Verification:** Unit tests for formatters; visual check.

#### T3-03 Clean up dead code and naming

- **Category:** Code quality · **Priority:** P3 · **Size:** Small · **Depends on:** T2-03 · **Findings:** FE-15
- **Problem:** Unused classes and exports, misplaced imports, mixed casing.
- **Evidence:** `auth-shell`, `auth-aside`, `auth-form`, `auth-field`, `auth-panel-register`; `.auth-alert`, `.sheet-in`; `Register.tsx:6-11`; `SALARY_TYPES`.
- **Why it matters:** Reviewers notice noise first.
- **Changes:** Remove unused items, move imports to the top, use camelCase for functions, add Prettier, and remove unused keys from the local `frontend/.env`.
- **Outcome:** Consistent files.
- **Acceptance criteria:** Lint and format checks pass; no unused exports.
- **Verification:** `eslint`, `prettier --check`, build.

### Stage 4: Backend and database

#### T4-01 Limit every stored field

- **Category:** Validation · **Priority:** P1 · **Size:** Small · **Depends on:** nothing · **Findings:** BE-04, BE-05
- **Problem:** Several text fields accept up to the 100 KB request limit; long names silently break notifications.
- **Evidence:** `UserModel.ts:55-114`, `JobModel.ts:120-123`, `NotificationController.ts:20-28`.
- **Why it matters:** One account can bloat public pages, and employers can miss applicants.
- **Changes:** Set limits (name 80, phone 20, location 100, title 100, skills 500, company 100, URLs 300) and restrict education, experience and availability to known values. Validate currency against ISO codes. Shorten names inside notification text. Match limits in the forms.
- **Outcome:** Predictable data and reliable notifications.
- **Acceptance criteria:** Oversized values return 400 with the field name; the longest allowed values still create a notification.
- **Verification:** Boundary tests. Check existing data for longer values before release.

#### T4-02 Replace the status toggle with an explicit status

- **Category:** Data integrity · **Priority:** P1 · **Size:** Small · **Depends on:** T7-01 · **Findings:** BE-06, BE-07
- **Problem:** Toggling is unsafe under concurrency and can "reopen" an expired job.
- **Evidence:** `JobController.ts:253-263`.
- **Why it matters:** The employer sees one state and candidates see another.
- **Changes:** Accept `{ "status": "active" | "closed" }` and update atomically only if the value changes. Notify only on a real change. Reject reopening an expired job with a message asking for a new date, and show "Extend date" for closed and expired jobs.
- **Outcome:** Repeated or parallel requests are harmless.
- **Acceptance criteria:** Two parallel "close" requests send one notification per applicant; reopening an expired job returns 409.
- **Verification:** Concurrency and state tests.

#### T4-03 Introduce consistent `/api/v1` routes

- **Category:** API design · **Priority:** P3 · **Size:** Medium · **Depends on:** T2-02, T7-01 · **Findings:** BE-13
- **Problem:** Routes repeat verbs and follow no convention.
- **Evidence:** `backend/src/routes/JobRoute.ts:19-32`.
- **Why it matters:** Reviewers judge an API by its routes.
- **Changes:** Add resource routes such as `GET /api/v1/jobs`, `POST /api/v1/jobs`, `PATCH /api/v1/jobs/:id/status`. Switch the client, keep old routes for one release, then remove them.
- **Outcome:** A predictable API.
- **Acceptance criteria:** The frontend uses only v1 routes; tests cover them.
- **Verification:** Integration and end-to-end tests.

#### T4-04 Paginate lists and correct the job index

- **Category:** Performance · **Priority:** P2 · **Size:** Medium · **Depends on:** T7-01 · **Findings:** BE-09, BE-14, DB-04, DB-05
- **Problem:** Four lists return everything, the index does not support the sort, and a GET request writes data.
- **Evidence:** `JobController.ts:179-186,318-337`, `ApplicationController.ts:97-99,134-139`, `JobModel.ts:155`.
- **Why it matters:** Popular jobs will produce slow, heavy pages.
- **Changes:** Add `skip` and `limit` with totals; select only fields the page shows; add `_id` as a sort tie-breaker. Replace the index with `{status: 1, createdAt: -1, expireAt: 1}`. Remove the write from `GET /saved`, since deletion already cleans saved jobs. Keep regex search; consider Atlas Search only if volume requires it.
- **Outcome:** Steady response size and time.
- **Acceptance criteria:** No list returns more than 50 items; the newest-jobs query plan has no `SORT` stage.
- **Verification:** `explain("executionStats")` with 20,000 seeded jobs; pagination tests.

#### T4-05 Make deletions transactional and visible to applicants

- **Category:** Data integrity · **Priority:** P2 · **Size:** Medium · **Depends on:** T7-01, a product decision · **Findings:** DB-01, BE-10
- **Problem:** A failure halfway leaves orphans; applicants lose their history without explanation.
- **Evidence:** `backend/src/utils/cascade.ts:13-42`.
- **Why it matters:** Seekers cannot tell what happened to an application.
- **Changes:** Run each cascade in a MongoDB transaction. For job deletion, recommended: mark the job as removed, hide it from search, keep applications as "Job removed" and notify applicants. Account deletion stays a hard delete for privacy.
- **Outcome:** All-or-nothing deletions and an honest history.
- **Acceptance criteria:** A forced error mid-delete changes nothing; applicants see "Job removed" and receive one notification.
- **Verification:** Tests on a MongoDB replica set, which transactions require.

#### T4-06 Correct the user data model

- **Category:** Database · **Priority:** P2 · **Size:** Medium · **Depends on:** T4-01, T7-01, a product decision · **Findings:** DB-02, DB-03
- **Problem:** Gender defaults to "male" and is never used; skills are stored differently on users and jobs.
- **Evidence:** `UserModel.ts:59-63,82-89`.
- **Why it matters:** The app stores incorrect personal data and cannot match skills.
- **Changes:** Recommended: remove gender from the form, schema and stored data. Convert user skills to an array with a one-off, repeatable script; keep a backup first.
- **Outcome:** Only useful, correct data.
- **Acceptance criteria:** No gender field remains; user and job skills share a format; running the script twice changes nothing.
- **Verification:** Run the script on a copy of the data and compare counts.

#### T4-07 Validate configuration at startup

- **Category:** Reliability · **Priority:** P2 · **Size:** Small · **Depends on:** nothing · **Findings:** SEC-12, OPS-05
- **Problem:** Missing settings are only logged, the health check reveals them, and DNS is changed for the whole process.
- **Evidence:** `app.ts:15-17,59-71`, `database.ts:19-35`.
- **Why it matters:** Errors should appear at deployment, not at the first login.
- **Changes:** Add `config/env.ts` that validates required values, including a minimum secret length, and stops with a clear message. Remove configuration details from the health response. Switch DNS only when `DNS_SERVERS` is set.
- **Outcome:** Broken configuration cannot go live unnoticed.
- **Acceptance criteria:** Starting without `JWT_TOKEN` fails with a clear message; health returns only the status.
- **Verification:** Unit tests for the validator.

### Stage 5: Frontend engineering

#### T5-01 Page titles, share tags and scroll reset

- **Category:** UX, SEO · **Priority:** P1 · **Size:** Small · **Depends on:** nothing · **Findings:** FE-07, FE-08
- **Problem:** Every tab says "DevHunt" and new pages open partly scrolled.
- **Evidence:** `frontend/index.html`, `frontend/src/App.tsx`.
- **Why it matters:** It affects every navigation and fails WCAG 2.4.2.
- **Changes:** Use React 19's built-in `<title>` on each page, for example "Senior React Developer at Acme | DevHunt". Scroll to the top on forward navigation and restore position on Back. Add default share tags, `robots.txt` and `JobPosting` structured data. Social previews per job need server rendering and are out of scope.
- **Outcome:** Clear tabs, history and arrival position.
- **Acceptance criteria:** Each route has a unique title; opening a job starts at the top; Back restores the list position.
- **Verification:** End-to-end test.

#### T5-02 Honest error states and fewer requests

- **Category:** Reliability · **Priority:** P1 · **Size:** Small · **Depends on:** T2-02 · **Findings:** FE-02, FE-10, FE-14
- **Problem:** Outages look like deleted jobs, "Show more" fails silently, and each bookmark refetches applications.
- **Evidence:** `JobDetails.tsx:92-98,110-140`, `Jobs.tsx:94-96`.
- **Why it matters:** Users abandon jobs that still exist.
- **Changes:** Show "not found" only for 404 and a retry state otherwise. Show an inline error on "Show more". Return `hasApplied` with the job for signed-in seekers, and depend on the user's ID rather than the whole user object.
- **Outcome:** Messages match reality.
- **Acceptance criteria:** A 503 shows a retry button; saving a job sends exactly one request.
- **Verification:** Component tests with mocked responses.

#### T5-03 Replace the heavy loading animation

- **Category:** Performance · **Priority:** P2 · **Size:** Small · **Depends on:** nothing · **Findings:** FE-09
- **Problem:** The loader downloads 316 KB of JavaScript.
- **Evidence:** `LoaderAnimation.tsx`, `Loader.tsx`.
- **Why it matters:** It delays the pages it is waiting for.
- **Changes:** Use the CSS spinner that already exists as the fallback. Remove `lottie-react`, the animation component and its JSON file.
- **Outcome:** About 46% less JavaScript on a cold signed-in page.
- **Acceptance criteria:** No Lottie code in the build; no `eval` warning.
- **Verification:** Compare build output before and after.

#### T5-04 Fix four small job-data defects

- **Category:** Functional defects · **Priority:** P2 · **Size:** Small · **Depends on:** nothing · **Findings:** FE-11, FE-12, FE-13
- **Problem:** Generic icons in applications, a wrong "Closed" date, blocked edits of expired jobs, and no closing date recorded.
- **Evidence:** `ApplicationController.ts:98`, `JobDetails.tsx:406-411`, `JobForm.tsx:343`.
- **Why it matters:** Small errors make the product look careless.
- **Changes:** Include `jobCategory` in the applications query. Store `closedAt` when a job closes and show it. Set the date minimum to the earlier of today and the saved date.
- **Outcome:** Correct details throughout.
- **Acceptance criteria:** Icons match categories; a job closed today shows today; an expired job's title can be edited without changing its date.
- **Verification:** Integration and component tests.

### Stage 6: UI/UX

#### T6-01 Accessible accent colour and one type scale

- **Category:** Design system · **Priority:** P1 · **Size:** Medium · **Depends on:** nothing · **Findings:** A11Y-01, UI-08
- **Problem:** The accent fails contrast on 14 of 16 tested routes; text sizes and corner radii are improvised.
- **Evidence:** `frontend/src/index.css:3-46`.
- **Why it matters:** One token change improves almost every page.
- **Changes:** Set `--accent: #047857` and `--accent-hover: #065F46`. Keep `#059669` as `--accent-decorative` for shapes. Add a solid placeholder colour of at least 4.5:1. Add the type scale from report section 7 and limit radii to small, medium, large and full. Replace arbitrary `text-[…rem]` values and move status and toast colours into tokens.
- **Outcome:** Readable text and a system future pages can follow.
- **Acceptance criteria:** No axe contrast violations; no arbitrary text sizes; nothing under 12 px.
- **Verification:** axe on all routes; before-and-after screenshots at five widths.

#### T6-02 Give the hero search enough room

- **Category:** Layout · **Priority:** P1 · **Size:** Small · **Depends on:** nothing · **Findings:** UI-01
- **Problem:** The keyword field has 58 px for text on desktop and none at 1024 px.
- **Evidence:** `HeroSection.tsx:66-98`.
- **Why it matters:** This is the main action on the main page.
- **Changes:** Keep fields stacked until the column is wide enough, or place the search across the full hero width below the headline. Give the keyword field at least 240 px, and location about 40% of the row.
- **Visual hierarchy:** headline, search, popular terms, then latest openings.
- **Outcome:** Users can read what they type.
- **Acceptance criteria:** The full placeholder is visible at 360, 390, 768, 1024, 1280 and 1440 px.
- **Verification:** Measured in the end-to-end suite.

#### T6-03 Use one form style

- **Category:** Design system · **Priority:** P2 · **Size:** Medium · **Depends on:** T6-01 · **Findings:** UI-02, A11Y-04
- **Problem:** Auth and wizard use small underlined fields; the rest uses boxed fields.
- **Evidence:** `FormFields.tsx:47-82`, `JobForm.tsx:10-11`.
- **Why it matters:** Sign-up is the first impression and the least legible form.
- **Changes:** Remove the underlined variant and use the boxed one everywhere, including the job form. Labels 14 px semibold, inputs 16 px and at least 44 px tall, 16 px between fields, and errors below the field.
- **Outcome:** One recognisable, comfortable form.
- **Acceptance criteria:** All forms use `FormField`; no input is under 16 px on mobile.
- **Verification:** Screenshots; check on an iPhone that focus does not zoom the page.

#### T6-04 Redesign the profile wizard for each role

- **Category:** UX · **Priority:** P2 · **Size:** Medium · **Depends on:** T1-09, T6-03 · **Findings:** UI-03, UI-04
- **Problem:** The logo outranks the task, editing looks like first-time setup, and employers answer job-seeker questions.
- **Evidence:** `ProfileCompleted.tsx:86-99,287-336,512-612`.
- **Why it matters:** Every user passes through this screen.
- **Changes:** Use the standard navbar and brand size, with the step title as the largest text. Remove the translucent header box. In edit mode, use "Edit profile", allow jumping between steps, and add Cancel. For employers, ask for name, role, company, location, website and company description; drop skills, education, experience and availability, and relax the matching server rule.
- **Visual hierarchy:** step title, fields, primary button, then preview.
- **Outcome:** Shorter and clearer for both roles.
- **Acceptance criteria:** Employers see only relevant fields; existing users can edit any step and cancel without saving.
- **Verification:** End-to-end tests for both roles in new and edit modes.

#### T6-05 Merge "Overview" and "Manage jobs"

- **Category:** Information architecture · **Priority:** P2 · **Size:** Medium · **Depends on:** a product decision · **Findings:** UI-05
- **Problem:** Two pages list the same jobs with different actions.
- **Evidence:** `JobsOverview.tsx`, `UpdateJobs.tsx`, and the duplicate route `/employer/getmyjobs`.
- **Why it matters:** Users must remember which page can do what.
- **Changes:** Recommended: "Jobs" becomes the single list, with applicant counts added. "Overview" becomes a summary: new applicants, jobs closing soon and key numbers, linking into the list. Redirect old URLs.
- **Outcome:** One place per purpose.
- **Acceptance criteria:** Every job action is available from the list; old links still work.
- **Verification:** End-to-end employer journey.

#### T6-06 Show company information and correct misleading copy

- **Category:** Product, content · **Priority:** P2 · **Size:** Small · **Depends on:** nothing · **Findings:** UI-06, UI-07
- **Problem:** Employers write a description nobody sees, and some text promises things that are not true.
- **Evidence:** `JobController.ts:29`, `EmployerAccount.tsx:25`, `HeroSection.tsx:126-150`, `ProfileCompleted.tsx:92-93`.
- **Why it matters:** Candidates want to know the company, and false claims cost trust.
- **Changes:** Return the employer's description, website and location with a job and show them in "About the company". Never expose username, email or phone. Remove "Live", replace "New roles are posted every day" with an error or empty message, and reword "better matches".
- **Outcome:** The interface keeps its promises.
- **Acceptance criteria:** A job page shows company details; the public response has no private fields.
- **Verification:** Integration test on response fields.

#### T6-07 Visual polish

- **Category:** UI · **Priority:** P3 · **Size:** Small · **Depends on:** T6-01 · **Findings:** UI-09
- **Problem:** Small inconsistencies in logo, casing and formatting.
- **Evidence:** Sidebar, login, register, wizard, profile and statistics screens.
- **Why it matters:** Details separate finished products from prototypes.
- **Changes:** One `Brand` component with the mark; sentence case everywhere; format phone numbers; show "3–5 years"; make the fifth statistics tile span the row on mobile; use weight 700 for the display font.
- **Outcome:** A consistent finish.
- **Acceptance criteria:** Each item is visible on the named screens.
- **Verification:** Screenshots at 390 and 1440 px.

#### T6-08 Accessibility structure and keyboard support

- **Category:** Accessibility · **Priority:** P1 · **Size:** Medium · **Depends on:** nothing · **Findings:** A11Y-02, A11Y-03, A11Y-05, A11Y-06
- **Problem:** An unlabelled phone field, a hidden drawer that receives focus, invalid lists, missing landmarks and incomplete ARIA patterns.
- **Evidence:** `ProfileCompleted.tsx:493-507`, `EmployerSidebar.tsx:82-86`, `JobDetails.tsx:559-565`, `AccountSettings.tsx:189-193`, `Register.tsx:138-162`, `Navbar.tsx:111-143`.
- **Why it matters:** Keyboard and screen-reader users lose their place.
- **Changes:** Connect the phone label; set `inert` on the closed drawer and manage focus when it opens; flatten the `dl` markup; add `main` and a skip link; use native radio inputs; drop `role="menu"` in favour of a plain list of links.
- **Outcome:** Predictable navigation without a mouse.
- **Acceptance criteria:** axe reports no serious violations; Tab never reaches an invisible element; arrow keys change the account type.
- **Verification:** axe, a keyboard-only walkthrough and one NVDA pass.

### Stage 7: Testing

#### T7-01 API integration tests

- **Category:** Testing · **Priority:** P0 · **Size:** Large · **Depends on:** nothing · **Findings:** QA-01
- **Problem:** Nothing protects existing behaviour.
- **Evidence:** No test files in the repository.
- **Why it matters:** Every other task needs a safety net.
- **Changes:** Add Vitest, Supertest and `mongodb-memory-server` in replica-set mode. Cover registration, login, rate limit, the role and ownership matrix, applying once, closed and expired jobs, status changes, withdrawal, cascades, password change and account deletion. Tests must refuse to run against a non-local database.
- **Outcome:** Current behaviour is recorded before it is changed.
- **Acceptance criteria:** Every route has a success and a failure test; `npm test` needs no real credentials; breaking an ownership check makes a test fail.
- **Verification:** Remove one check on purpose and confirm the failure.

#### T7-02 Unit tests

- **Category:** Testing · **Priority:** P1 · **Size:** Small · **Depends on:** T7-01 for the setup · **Findings:** QA-01
- **Problem:** Edge cases in small functions are unchecked.
- **Evidence:** `sanitize.ts`, `url.ts`, `status.ts`, `format.ts`, `jobForm.ts`, `safeNextPath` in `Login.tsx`.
- **Why it matters:** These functions guard security and dates.
- **Changes:** Test URL safety, return paths, regex escaping, salary and expiry rules, job state at the expiry moment and dates in several time zones.
- **Outcome:** Fast feedback on rules.
- **Acceptance criteria:** Every listed function has normal, boundary and hostile input tests.
- **Verification:** Runs in CI.

#### T7-03 Component tests

- **Category:** Testing · **Priority:** P1 · **Size:** Medium · **Depends on:** T1-09 · **Findings:** QA-01
- **Problem:** Interface defects such as FE-01 pass every current check.
- **Evidence:** `ProfileCompleted.tsx`, `JobForm.tsx`, `JobDetails.tsx`, `ProtectedRoute.tsx`.
- **Why it matters:** These components hold the most logic.
- **Changes:** Use Vitest and Testing Library with Mock Service Worker. Test through visible labels and roles, not internals.
- **Outcome:** Forms and error states are protected.
- **Acceptance criteria:** A test fails if "Continue" submits, or if a 503 shows "not found".
- **Verification:** Revert T1-09 locally and confirm the failure.

#### T7-04 End-to-end and accessibility tests

- **Category:** Testing · **Priority:** P1 · **Size:** Medium · **Depends on:** T7-01, T6-01, T6-08 · **Findings:** QA-01
- **Problem:** No complete journey is ever exercised.
- **Evidence:** No browser tests in the repository.
- **Why it matters:** Users experience journeys, not functions.
- **Changes:** Use Playwright against a local build and temporary database. Cover the seeker journey, the employer journey, profile editing and account deletion, at desktop and mobile sizes, with axe on each page.
- **Outcome:** Proof that the product works.
- **Acceptance criteria:** Both journeys pass in Chromium, Firefox and WebKit; no serious axe violations.
- **Verification:** Runs in CI with a saved report.

### Stage 8: Security hardening

#### T8-01 Password reset and email verification

- **Category:** Security, product · **Priority:** P1 · **Size:** Large · **Depends on:** T1-03, T7-01, an email provider · **Findings:** SEC-03
- **Problem:** Lost passwords cannot be recovered and addresses are not confirmed.
- **Evidence:** `backend/src/routes/UserRoute.ts`.
- **Why it matters:** No real service can launch without this.
- **Changes:** Choose a transactional email service. Add random single-use tokens stored as hashes: 30 minutes for reset, 24 hours for verification. Always give the same answer whether or not the address exists. A reset ends all sessions. Require a verified address before posting or applying, and let existing users verify when they next sign in.
- **Outcome:** A complete account lifecycle.
- **Acceptance criteria:** Used and expired links fail; responses do not reveal accounts; requests are rate limited.
- **Verification:** Integration tests with a fake mailer.

#### T8-02 Security headers for the website

- **Category:** Security · **Priority:** P1 · **Size:** Small · **Depends on:** T5-03 for the strict policy · **Findings:** SEC-05
- **Problem:** Only the API has protective headers configured.
- **Evidence:** `vercel.json:10-17`.
- **Why it matters:** Pages can be framed by another site.
- **Changes:** Add `Content-Security-Policy` (self, plus Google Fonts), `frame-ancestors 'none'`, `X-Content-Type-Options`, `Referrer-Policy` and `Permissions-Policy`. Start in report-only mode. Self-hosting the fonts would simplify the policy.
- **Outcome:** Browsers block framing and unexpected scripts.
- **Acceptance criteria:** Headers appear on a preview deployment and no page reports a violation.
- **Verification:** `curl -I` on the preview; browser console on every page.

#### T8-03 Revoke sessions at logout

- **Category:** Security · **Priority:** P2 · **Size:** Small · **Depends on:** T7-01 · **Findings:** SEC-06, SEC-13
- **Problem:** A copied token keeps working after logout.
- **Evidence:** `UserController.ts:151-154`.
- **Why it matters:** Logging out should end access.
- **Changes:** Add a session ID to the token and a `revokedSessions` collection with a TTL index, checked in `Protect`. Either remove the `COOKIE_SAMESITE=none` option or check the `Origin` header on state-changing requests.
- **Outcome:** Logout really ends that session, without affecting other devices.
- **Acceptance criteria:** A token returns 401 after logout; another device stays signed in.
- **Verification:** Integration tests.

#### T8-04 Harden usernames, passwords and login timing

- **Category:** Security · **Priority:** P2 · **Size:** Medium · **Depends on:** T7-01 · **Findings:** SEC-07, SEC-08, SEC-09
- **Problem:** Look-alike usernames, trivial passwords and measurable login differences.
- **Evidence:** `UserController.ts:16-20,51-56,120-128`.
- **Why it matters:** Together they make targeted guessing easier.
- **Changes:** Allow only letters, digits, `_`, `.` and `-`, and enforce case-insensitive uniqueness with a collation index; resolve existing conflicts first. Reject common passwords from a local list, with no forced symbol rules. Compare against a dummy hash when the user does not exist.
- **Outcome:** Fewer clues and stronger accounts.
- **Acceptance criteria:** `EmployerA` is refused if `employerA` exists; `aaaaaaaa` is refused; median login times for known and unknown users differ by less than 10 ms locally.
- **Verification:** Integration tests and a repeated timing check.

#### T8-05 Validate the return path after login

- **Category:** Security · **Priority:** P2 · **Size:** Small · **Depends on:** nothing · **Findings:** SEC-10
- **Problem:** A crafted link crashes login. A library update could change that crash into a redirect.
- **Evidence:** `Login.tsx:8-11`.
- **Why it matters:** The current safety is accidental.
- **Changes:** Resolve the value with `new URL(raw, window.location.origin)` and accept it only if the origin matches. Return path, query and hash.
- **Outcome:** Only internal pages are possible.
- **Acceptance criteria:** `/\host`, a tab-prefixed path and `//host` all lead to the default page.
- **Verification:** Unit tests plus one browser test.

### Stage 9: DevOps

#### T9-01 Complete the CI quality gate

- **Category:** CI/CD · **Priority:** P1 · **Size:** Small · **Depends on:** T7-01 · **Findings:** OPS-01, OPS-04
- **Problem:** CI cannot catch behavioural or dependency problems.
- **Evidence:** `.github/workflows/ci.yml`, `vercel.json:3`.
- **Why it matters:** A green check should mean something.
- **Changes:** Add backend linting, tests and `npm audit --omit=dev --audit-level=high`. Use `npm ci` on Vercel. Enable Dependabot. Make the checks required on `main`. A malware check was deliberately removed earlier; the branch protection in T1-01 is the stronger control, and restoring a check is the owner's choice.
- **Outcome:** Broken changes cannot merge.
- **Acceptance criteria:** A pull request with a failing test cannot be merged.
- **Verification:** Open a test pull request that fails on purpose.

#### T9-02 Structured logs and error tracking

- **Category:** Observability · **Priority:** P2 · **Size:** Medium · **Depends on:** T3-01 · **Findings:** OPS-02
- **Problem:** Production faults leave almost no trace.
- **Evidence:** `console.error` calls throughout `backend/src`.
- **Why it matters:** You cannot fix what you cannot see.
- **Changes:** Log JSON with request ID, route, status and duration. Never log bodies, cookies, tokens or connection strings. Return the request ID with 500 errors. Report frontend errors from `ErrorBoundary`. Add an uptime check on `/api/health`.
- **Outcome:** A reported problem can be traced to one request.
- **Acceptance criteria:** A forced error can be found by its ID; logs contain no personal data.
- **Verification:** Test in a preview deployment.

#### T9-03 Operations runbook

- **Category:** Operations · **Priority:** P2 · **Size:** Small · **Depends on:** nothing · **Findings:** OPS-03
- **Problem:** Recovery steps exist only in memory.
- **Evidence:** No operations documentation in the repository.
- **Why it matters:** Incidents are the worst time to improvise.
- **Changes:** Write `docs/operations.md`: environments, release checklist, Vercel rollback, data-change scripts, Atlas backup and restore, secret rotation, and what to do if `main` is replaced. Free Atlas tiers may not include backups, so confirm this and schedule `mongodump` if needed.
- **Outcome:** Anyone can recover the service.
- **Acceptance criteria:** One restore into a test database has been completed using only the document.
- **Verification:** Record the date and result of that restore.

### Stage 10: Documentation and portfolio

#### T10-01 Correct and complete the README

- **Category:** Documentation · **Priority:** P1 · **Size:** Small · **Depends on:** nothing · **Findings:** DOC-01, DOC-02, DOC-03
- **Problem:** Wrong Node version, no screenshots, no licence file.
- **Evidence:** `README.md:85`, `frontend/README.md:3`.
- **Why it matters:** It is the first and often the only page a reviewer reads.
- **Changes:** Require Node 20.19+ and add `engines` and `.nvmrc`. Use `npm ci`. Add screenshots, live link, demo accounts with sample data, test commands, a CI badge and links to `docs/`. Add `LICENSE`. Move product detail below setup.
- **Outcome:** Understood in a minute, running soon after.
- **Acceptance criteria:** Someone new can start the project using only the README.
- **Verification:** Follow it in a fresh clone.

#### T10-02 Architecture, API and decision records

- **Category:** Documentation · **Priority:** P2 · **Size:** Medium · **Depends on:** T2-01, preferably T4-03 · **Findings:** DOC-02, PROC-03
- **Problem:** Design and reasoning are not recorded.
- **Evidence:** No `docs/` folder.
- **Why it matters:** Explaining decisions demonstrates engineering ability better than code alone.
- **Changes:** Add `docs/architecture.md` with diagrams, `docs/api.md` or an OpenAPI file, business rules with acceptance criteria, and short decision records: cookie sessions, one Vercel deployment, IT-only categories, MongoDB rate limiting.
- **Outcome:** The project explains itself.
- **Acceptance criteria:** Every route is documented; each record states context, decision and trade-offs.
- **Verification:** Compare the reference with the route files.

#### T10-03 Professional commit and PR practice

- **Category:** Process · **Priority:** P1 · **Size:** Small · **Depends on:** nothing · **Findings:** PROC-01, PROC-02, PROC-03
- **Problem:** Half of the commits start with "Done", and recent ones are not linked to the GitHub profile.
- **Evidence:** `git log`; the author email setting is not an address.
- **Why it matters:** Reviewers read history, and unlinked commits do not count as contributions.
- **Changes:** Set `git config user.email` to the no-reply address shown in GitHub's email settings. Write messages such as `fix(auth): normalise rate-limit keys`. Use one purpose per PR, with a template covering what, why, testing and screenshots. Do not rewrite old history to make it look better.
- **Outcome:** A history that explains the project.
- **Acceptance criteria:** New commits show your avatar on GitHub; every PR uses the template.
- **Verification:** Check the next pull request.

---

## 5. Working rules during implementation

1. No code changes start before the owner approves a milestone.
2. Each task is a separate, reviewable change with its own tests.
3. After each task: type check, lint, build and tests, then an update to `PROJECT_REMEDIATION_PROGRESS.md` listing what changed, what was tested and what risk remains.
4. Business rules change only where a task says so. Tasks marked "needs a product decision" wait for an answer.
5. Before running any npm command, confirm that `main` was not replaced (see T1-01).
