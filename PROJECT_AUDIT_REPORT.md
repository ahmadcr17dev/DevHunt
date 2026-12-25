# DevHunt: Project Audit Report

| | |
|---|---|
| **Audit date** | 2026-12-25 |
| **Commit reviewed** | `2a0cb65` (same tree as `448b2a4`) |
| **Scope** | All backend and frontend source files, configuration, CI, documentation and Git history |
| **Mode** | Read-only. No application source was changed |
| **Revision** | 2: re-reviewed critically on the same day. Section 14 lists what the first version got wrong or missed |
| **Companion** | [PROJECT_IMPROVEMENT_ROADMAP.md](PROJECT_IMPROVEMENT_ROADMAP.md) turns every actionable finding into a task |

> **Before you push this file:** it describes weaknesses that are not fixed yet, including a working login rate-limit bypass. If the repository is public, finish Stage 1 of the roadmap first.

---

## 1. Executive summary

DevHunt is a two-sided IT job board: a React 19 single-page app and an Express 5 / MongoDB API, deployed together on Vercel. The code is better than its engineering process. Server-side ownership checks held up in every access-control test, both TypeScript builds pass in strict mode, lint is clean, and the interface is coherent and responsive.

It is **not ready for production**, for four reasons:

1. **The repository is being tampered with repeatedly.** Since at least 22 August 2026, twelve commits on `main` have been rewritten to include obfuscated code while keeping the developer's name. The method matches a publicly documented campaign. `main` is clean today, but nothing found in this audit shows that the attacker's access has been removed.
2. **There are no automated tests.** Not one unit, integration, API or end-to-end test exists.
3. **Accounts are not well protected.** Changing the letter case of the login URL resets the rate limiter. The API accepts a very short signing secret, and the local one has only 11 characters. There is no password reset and no email verification.
4. **Core flows contain real defects.** Editing a profile saves and exits before the last step can be reached, "remote" finds no remote jobs, "Highest salary" compares different currencies and pay periods as plain numbers, and a single key press can tell an applicant they were accepted.

**Overall: 50 / 100.** Solid junior-to-mid-level application code with an immature process around it. Most fixes are small. The largest gains come from securing the repository, adding tests and fixing about ten confirmed defects, not from re-architecting.

### Genuine strengths (verified, not assumed)

| Strength | How it was verified |
|---|---|
| Server-enforced ownership and roles | Another employer got 403/404 on view, edit, delete, toggle and status change; another seeker could not withdraw someone else's application |
| No mass assignment | `employer`, `status` and `role` sent by a client were ignored |
| NoSQL operator injection rejected | `{"$ne":""}` in the login body returned 400 |
| Duplicate protection under concurrency | Three parallel applications gave one 201 and two 409; the same for registration |
| Password change revokes older sessions | Old token returned 401 afterwards |
| Clean deletion cascade | Deleting an employer left no jobs, applications, notifications or saved references |
| Responsive layout | No horizontal overflow on 17 screens at 5 widths, and no cut-off text or controls at 320 px except on the company profile (UI-10) |
| Visible keyboard focus | 2 px accent outline on inputs and buttons |
| Accessible modal | Focus trap, Escape, focus return and scroll lock in [Modal.tsx](frontend/src/components/ui/Modal.tsx) |
| No committed secrets found | No `.env` file in any commit; only placeholder connection strings in history |

---

## 2. How the audit was done

**Reading.** Every source file was read in full.

**Static checks.** Backend and frontend type checks, ESLint, a production build and `npm audit` for all three packages.

**Runtime checks.** The compiled API and built frontend were run locally against a throwaway in-memory MongoDB with dummy secrets. The real database was never contacted. From the project's `.env` files, only the setting names and the length of the signing secret were read. API probes covered authentication, authorization, business rules, concurrency and query plans. Microsoft Edge was automated across 17 screens at 1440, 1280, 768, 390 and 360 px, with axe-core on 16 routes.

**Discarded results.** Three suspicions were tested and dropped, so they are not reported as defects:

- *Open redirect through `/login?next=`.* Retested in the second pass with ten crafted paths. None left the site; six crashed to the error screen (SEC-10).
- *Duplicate applications under concurrency.* This appeared only because the test had deleted the database indexes.
- *Missing focus ring on buttons.* The ring is there once the transition finishes.

### Not verified

| Item | What is missing |
|---|---|
| Whether secrets were stolen | Payload was not executed or decoded; no access to Vercel build logs or Atlas access logs |
| How the attacker gets write access | No access to the GitHub account's sessions, tokens, SSH keys or audit log. Published reports disagree on whether this campaign uses stolen tokens or the infected computer itself |
| Length of the production `JWT_TOKEN` | No access to the Vercel environment. Only the local value was measured (SEC-14) |
| Branch protection, 2FA, Dependabot | Repository settings are not visible from a clone |
| Production headers, environment, URL | The live site was not contacted |
| Atlas backups and network rules | No Atlas access |
| Firefox, Safari, real devices, screen readers | Only Edge was used |
| Behaviour under load | No load test; the query figures come from one machine with 20,000 jobs |

---

## 3. Architecture overview

### What it does

Job seekers register, complete a profile, search, save and apply to IT jobs, then track status. Employers post and manage jobs, review applicants and see statistics. Both receive in-app notifications.

```mermaid
flowchart LR
  subgraph Browser
    SPA["React 19 SPA<br/>React Router, Tailwind v4, Axios"]
  end
  subgraph Vercel
    CDN["Static hosting<br/>frontend/dist"]
    FN["api/index.ts<br/>one serverless function"]
  end
  subgraph Express["Express 5 app (backend/src)"]
    MW["helmet, cors, json, cookies<br/>DB readiness gate, rate limit"]
    AUTH["Protect, EmployerOnly, JobSeekerOnly"]
    C["Controllers<br/>User, Job, Application, Notification"]
    M["Mongoose models + cascade helper"]
  end
  DB[("MongoDB Atlas<br/>users, jobs, applications, notifications")]
  SPA -->|HTML, JS, CSS| CDN
  SPA -->|"/api/* with HttpOnly JWT cookie"| FN --> MW --> AUTH --> C --> M --> DB
  SPA -.->|web fonts| GF["Google Fonts"]
```

| Area | Current state |
|---|---|
| **Frontend** | 35 component files. Public pages load eagerly, signed-in pages lazily. Session in `AuthContext`, toasts in `ToastProvider`, all other state local. No server-state cache |
| **Backend** | Routes → controllers → Mongoose. No service layer; business rules live in controllers |
| **Database** | 4 collections. References by ObjectId, uniqueness by index, cascades in application code |
| **Auth** | 7-day JWT in an HttpOnly, SameSite=Lax cookie. The role is re-read from the database on every request |
| **External services** | MongoDB Atlas, Vercel, Google Fonts. No payment, delivery, email or webhook integration |
| **Delivery** | GitHub Actions builds both apps and lints the frontend. Vercel builds from the repository |

**Main workflows:** register → profile wizard → role home; search → job detail → apply → employer notified; employer changes status → seeker notified; close job → pending applicants notified; delete job or account → cascade.

---

## 4. Engineering assessment

**Scale.** 90+ exemplary · 75–89 professional with minor gaps · 60–74 sound, with clear defects · 40–59 significant gaps · below 40 major deficiency or missing.

| Dimension | Score | Main evidence |
|---|---:|---|
| Architecture and design | 62 | Clear module split and one origin; no service layer, business rules in controllers, constants duplicated across apps |
| Code quality | 66 | Strict typing, no `any` misuse, helpful comments; duplicated helpers, 697-line component, mixed naming |
| Frontend engineering | 62 | Good loading and empty states; wizard defect, no API client, errors shown as "not found" |
| Backend engineering | 62 | Strong validation intent and authorization; unbounded fields, non-idempotent toggle, unpaginated lists |
| Database engineering | 60 | Correct unique indexes; index order, no transactions, mismatched data types |
| Security | 30 | Good application basics, outweighed by repeated repository compromise, limiter bypass, a weak signing secret and no abuse controls |
| API integrations | Not assessed | No third-party business integration exists. The payment and delivery criteria do not apply |
| Performance | 65 | Code splitting and lean pages; 84 KB (gzip) spinner animation, in-memory sort |
| Testing and QA | 8 | No tests. Credit only for type checks, lint and build in CI |
| UI/UX | 66 | Coherent, calm visual language; cramped hero search, two form styles, applicant decisions sent without confirmation |
| Accessibility | 53 | Good modal, focus and reflow; brand colour fails contrast, error messages vanish after 2.5 seconds |
| SDLC maturity | 28 | Branches and PRs are used; no requirements, reviews, tests or usable commit history |
| Documentation | 58 | README explains the product well; wrong Node version, no API or architecture docs |
| Deployment readiness | 35 | CI and health check exist; no monitoring, rollback, backup or incident procedure |
| **Average of 13 assessed** | **50** | |

---

## 5. Critical and high-priority findings

### SEC-01 (CRITICAL): commits on `main` are repeatedly replaced with malicious versions

**What was found.** Payload commits add obfuscated files (`init`, `backend/init`, `frontend/init`, about 32 KB each, hidden on a single 31,842-character line), prefix the npm scripts with `node init &&`, and append hidden code to `frontend/eslint.config.js`.

**Twelve commits introduced it.** Each keeps the original author, message and author date:

| Kind | Commits |
|---|---|
| Ordinary commits (4) | `31c21b7` (22 Aug), `8d48f89` (15 Nov), `5ade140` (21 Nov), `4f1c256` (23 Nov) |
| Pull-request merges (8) | #6 `4ca96e4`, #10 `be9918b`, #12 `aee8365`, #14 `d670e8a`, #16 `c14bde6`, #19 `99cb2d0`, #21 `08fd349`, #22 `2c81b85` |

**Evidence that these are rewrites**

- Two of them have a clean twin with the same author, date and message: `f8d018c` / `5ade140` and `4edd7f0` / `4f1c256`. This clone's log shows that the clean `f8d018c` was pushed; the infected version came back with a later pull.
- The two earliest rewrites carry a Central European time zone (+02:00, +01:00). The developer's own commits use +05:00.
- An earlier investigation confirmed force pushes that replaced the genuine merges of #19, #21 and #22.
- None of the eight merges is signed, while genuine merges made on github.com are.

**A known campaign.** This is how researchers describe "PolinRider": the latest commit is amended, its author, message and date are kept, and the result is force-pushed ([Cloud Security Alliance](https://labs.cloudsecurityalliance.org/research/csa-research-note-polinrider-github-repo-poisoning-20261129/), [Socket](https://socket.dev/blog/polinrider-github-packagist)). The `init` files are not mentioned there, so the match is in method and the attribution is **not confirmed**.

**Current state.** `main` (`2a0cb65`, PR #23, committed by GitHub) is clean. The local branches **`Checks`** and **`remove-virus-01`** still contain the live payload; running any npm script on them executes it. Two old stashes (`stash@{0}`, `stash@{1}`) were created on infected commits. Their own changes are clean, but `git stash branch` or checking one out would restore the payload. The first rewritten commit also added `config.bat` to `.gitignore`. Nothing in the project uses that file, so the computer should be searched for it.

**Impact.** Arbitrary code execution on the developer's computer and in any Vercel build of an affected commit, because the build command runs the infected `build` script. Eighteen of the developer's own commits were made on trees that carried the payload, so it should be assumed to have run. Treat `MONGO_URI`, `JWT_TOKEN`, browser sessions, SSH keys and tokens as exposed **since August**. Actual theft is not verified.

**Why cleaning is not enough.** Every past clean-up was undone within days. Both sources advise rebuilding an affected computer instead of cleaning it, and changing secrets from a different, clean device.

### SEC-02 (HIGH): the login rate limit can be bypassed

[RateLimit.ts:13](backend/src/middlewares/RateLimit.ts#L13) builds its key from the URL exactly as typed, while Express matches routes case-insensitively. After 10 failures `/api/auth/login` returned 429, but `/api/auth/Login`, `/api/auth/lOgin` and `/AUTH/login` were accepted from the same IP, and the correct password at `/api/auth/LOGIN` logged in (200). Counters also live in the memory of each serverless instance, and there is no per-account limit.

The limiter also blocks the wrong people. It counts successful logins, so the 11th correct login within 15 minutes from one address was refused (429). An office or university shares one address.

### SEC-03 (HIGH): no password reset and no email verification

A forgotten password or username means a permanently lost account, because login accepts only the username. Email addresses are never checked, so anyone can register with another person's address, and employers may contact the wrong person. A mistyped address cannot be corrected, since no route changes the email.

### SEC-04 (HIGH): known-vulnerable dependencies

| Package | Critical | High | Moderate | Affected packages of note |
|---|---:|---:|---:|---|
| backend | 3 | 2 | 2 | `mongodb`, `mongoose`, `proxy-addr`, `body-parser`, `path-to-regexp` |
| frontend | 1 | 8 | 1 | `vite`, `react-router`, `axios`, `form-data` |
| root | 0 | 5 | 4 | `@vercel/node` and its tree |

The second pass read the individual advisories and compared them with how the code uses each package:

| Package | Applies to this project? |
|---|---|
| `body-parser` (denial of service) | **Likely.** Every request passes through `express.json()`, before login |
| `react-router` (redirect through a backslash in `useNavigate`) | **Partly.** This is the code path of SEC-10. It crashes here instead of redirecting |
| `vite` (file access through the dev server) | **During development only** |
| `mongodb` (timeout can expose other users' replies) | **Not verified.** The app does not set the driver's `timeoutMS` option |
| `mongoose` (`sanitizeFilter`), `proxy-addr` (trusted subnets) | **Unlikely.** Neither feature is used |
| `axios` proxy issues, `form-data`, `follow-redirects` | **No.** They affect Node.js, and here Axios runs in the browser |
| Root packages | **Unlikely.** They come from `@vercel/node`, which no project file imports |

The rating stays HIGH because at least one advisory probably affects production, and `npm audit` offers non-breaking fixes for everything in the backend and frontend.

### SEC-14 (HIGH): the API accepts a guessable signing secret

Login cookies are signed with `JWT_TOKEN`, and nothing checks how strong it is. In a local test the API started with the secret `abcde`. Using that secret and an employer's ID, which every public job page exposes, a forged cookie signed in as that employer.

The secret in the local `backend/.env` has **11 characters**; at least 32 random bytes are recommended for this algorithm. Anyone with an account can test guesses against their own cookie offline, without being noticed. The production value is **not verified**. If it is the same or similarly short, treat this as critical.

### FE-01 (HIGH): "Continue" submits the profile and skips step 3

In [ProfileCompleted.tsx:666-688](frontend/src/components/ProfileCompleted.tsx#L666-L688) the "Continue" and "Save profile" buttons share one position without a `key`. React reuses the element and changes its type to `submit` during the click, so the browser submits the form.

- **Existing users:** pressing "Continue" on step 2 sent the save request and redirected to `/jobspage`. The bio, LinkedIn and portfolio fields cannot be edited.
- **New users:** step 3 opens with a validation error already triggered.

### QA-01 (HIGH): no automated tests

No test file, test script or test dependency exists in any package. Every defect in this report reached `main` with a green build.

---

## 6. Findings register

**Status:** *Verified* = reproduced at runtime. *Code* = confirmed by reading the code. *Repo* = confirmed from repository contents or tooling.

### Security

| ID | Category | Finding | Evidence / File | Impact | Severity | Recommendation |
|---|---|---|---|---|---|---|
| SEC-01 | Supply chain | Twelve commits on `main` replaced with malicious versions since August | Section 5. *Repo* | Code execution, presumed secret exposure | CRITICAL | T1-01, T1-02, T1-10 |
| SEC-02 | Brute force | Rate limiter bypass; per-instance counters; correct logins are counted and blocked | [RateLimit.ts:13](backend/src/middlewares/RateLimit.ts#L13), [app.ts:85-90](backend/src/app.ts#L85-L90). *Verified* | Password guessing at scale | HIGH | T1-03 |
| SEC-03 | Account recovery | No password reset, username recovery, email verification or email change | [UserRoute.ts](backend/src/routes/UserRoute.ts). *Code* | Lost accounts, false identities | HIGH | T8-01 |
| SEC-04 | Dependencies | 26 vulnerable packages across three trees | `npm audit`. *Repo* | Request-parsing denial of service is likely; most others do not apply (section 5) | HIGH | T1-04 |
| SEC-05 | Headers | Static site configured without CSP, frame or referrer policy; helmet covers only the API | [vercel.json:10-17](vercel.json#L10-L17). *Code* | Clickjacking, weaker XSS containment | MEDIUM | T8-02 |
| SEC-06 | Sessions | Logout only clears the cookie; the old token still returned 200 | [UserController.ts:151-154](backend/src/controllers/UserController.ts#L151-L154). *Verified* | A copied token works for up to 7 days | LOW | T8-03 |
| SEC-07 | Enumeration | Login takes about 78 ms for existing users, 14 ms for unknown ones | [UserController.ts:120-128](backend/src/controllers/UserController.ts#L120-L128). *Verified* | Reveals valid usernames | LOW | T8-04 |
| SEC-08 | Identity | `EmployerA` and `employerA` can both exist; `<b>x</b>` and names with spaces are accepted | [UserController.ts:51-56](backend/src/controllers/UserController.ts#L51-L56). *Verified* | Impersonation (output is escaped, so not XSS) | LOW | T8-04 |
| SEC-09 | Passwords | `aaaaaaaa` accepted | [UserController.ts:16-20](backend/src/controllers/UserController.ts#L16-L20). *Verified* | Easily guessed accounts | LOW | T8-04 |
| SEC-10 | Input handling | `/login?next=/%5Chost` crashes to the error screen | [Login.tsx:8-11](frontend/src/components/Login.tsx#L8-L11). *Verified* | Broken login link; no redirect occurs | LOW | T8-05 |
| SEC-11 | Abuse | No limits on posting, applying or searching | [app.ts:85-90](backend/src/app.ts#L85-L90). *Code* | Spam listings and notifications | LOW | T1-03 |
| SEC-12 | Configuration | API starts without `JWT_TOKEN` or `MONGO_URI`; health endpoint tells anonymous callers which are set | [app.ts:15-17](backend/src/app.ts#L15-L17), [app.ts:59-71](backend/src/app.ts#L59-L71). *Verified* | Late failures, minor disclosure | LOW | T4-07 |
| SEC-13 | Cross-site access | Protection relies only on SameSite=Lax. Two documented options weaken it: `COOKIE_SAMESITE=none` removes it, and `VERCEL_PREVIEW_PREFIX=devhunt` trusts any site named `devhunt-….vercel.app`, including an attacker's | [cookieOptions.ts:7-18](backend/src/utils/cookieOptions.ts#L7-L18), [app.ts:32-37](backend/src/app.ts#L32-L37). *Verified* for the origin rule | Together they would let another site act as the user; none in the default setup | LOW | T4-07 |
| SEC-14 | Sessions | Signing secret of any length accepted; the local one has 11 characters | [AuthMiddleware.ts:16](backend/src/middlewares/AuthMiddleware.ts#L16), [app.ts:15-17](backend/src/app.ts#L15-L17). *Verified* locally; production not verified | Forged login as any user | HIGH | T1-02, T4-07 |
| SEC-15 | Data exposure | Employers receive applicants' login usernames, although the code says usernames must never be published | [ApplicationController.ts:134-138](backend/src/controllers/ApplicationController.ts#L134-L138), [JobController.ts:25-29](backend/src/controllers/JobController.ts#L25-L29). *Verified* | Half of a login handed to strangers | LOW | T8-04 |
| PRIV-01 | Privacy | Phone, email, gender and career data are collected without a privacy notice, terms or contact address | [Footer.tsx](frontend/src/components/Footer.tsx), [Register.tsx](frontend/src/components/Register.tsx). *Code* | Users cannot know how their data is used; legal duties depend on the country | MEDIUM | T8-07 |

### Business logic, backend and database

| ID | Category | Finding | Evidence / File | Impact | Severity | Recommendation |
|---|---|---|---|---|---|---|
| BE-01 | Business rule | Profile completion is enforced only in the UI; the API let users without a profile post and apply | [JobRoute.ts:23](backend/src/routes/JobRoute.ts#L23), [ApplicationRoute.ts:14](backend/src/routes/ApplicationRoute.ts#L14). *Verified* | Anonymous-looking employers and applicants | MEDIUM | T1-06 |
| BE-02 | Search | "City or remote" searches only location text; `remote` returned 0 with a remote job present | [JobController.ts:146-149](backend/src/controllers/JobController.ts#L146-L149). *Verified* | Seekers miss matching jobs | MEDIUM | T1-07 |
| BE-03 | Sorting | "Highest salary" sorts raw numbers: 150,000 PKR a month ranked above 120,000 USD a year | [JobController.ts:122-126](backend/src/controllers/JobController.ts#L122-L126). *Verified* | Misleading results | MEDIUM | T1-08 |
| BE-04 | Validation | Most profile fields and `salaryCurrency` have no length limit; 80 KB and 60 KB values were stored | [UserModel.ts:55-114](backend/src/models/UserModel.ts#L55-L114), [JobModel.ts:120-123](backend/src/models/JobModel.ts#L120-L123). *Verified* | Oversized public pages | MEDIUM | T4-01 |
| BE-05 | Notifications | A 400-character name makes the message exceed 300 characters; the error is swallowed and the employer is never notified | [NotificationController.ts:20-28](backend/src/controllers/NotificationController.ts#L20-L28). *Verified* | Silent loss of a business event | MEDIUM | T4-01 |
| BE-06 | Concurrency | Status "toggle" is read-then-write; two parallel calls both returned "closed" | [JobController.ts:253-263](backend/src/controllers/JobController.ts#L253-L263). *Verified* | Wrong state, duplicate notifications | MEDIUM | T4-02 |
| BE-07 | State | Reopening a closed job that has expired reports "active", but it still rejects applications | [JobController.ts:262](backend/src/controllers/JobController.ts#L262), [UpdateJobs.tsx:215-231](frontend/src/components/UpdateJobs.tsx#L215-L231). *Verified* | Employer believes the job is live | MEDIUM | T4-02 |
| BE-08 | Error handling | A database error inside `Protect` returns 401 "Invalid or expired token" | [AuthMiddleware.ts:31-33](backend/src/middlewares/AuthMiddleware.ts#L31-L33). *Verified* | Brief outages sign users out | MEDIUM | T1-05 |
| BE-09 | Scalability | Applicants, applications, own jobs and saved jobs are unpaginated; 500 applicants gave 0.8 MB in 164 ms locally | [JobController.ts:179-186](backend/src/controllers/JobController.ts#L179-L186), [ApplicationController.ts:134-139](backend/src/controllers/ApplicationController.ts#L134-L139). *Verified* | Slower pages for very popular jobs | LOW | T4-04 |
| BE-10 | Data lifecycle | Deleting a job erases every application with no notice to applicants | [cascade.ts:13-21](backend/src/utils/cascade.ts#L13-L21). *Code* | Seekers' history vanishes unexplained | MEDIUM | T4-05 |
| BE-11 | Architecture | Business rules, persistence and HTTP are mixed in controllers; one controller imports another for `notify` | [JobController.ts:5](backend/src/controllers/JobController.ts#L5), [ApplicationController.ts:8](backend/src/controllers/ApplicationController.ts#L8). *Code* | Hard to unit test or reuse | LOW | T2-01 |
| BE-12 | Duplication | `paramId` repeats `firstString`; duplicate-key check rewritten by hand; three error-handling styles | [ApplicationController.ts:10-11](backend/src/controllers/ApplicationController.ts#L10-L11), [:75-80](backend/src/controllers/ApplicationController.ts#L75-L80). *Code* | Fixes must be repeated | LOW | T3-01 |
| BE-13 | API design | `getalljobs`, `getjobsbyid`, `togglejobstatus`: verbs repeated in paths | [JobRoute.ts:19-32](backend/src/routes/JobRoute.ts#L19-L32). *Code* | Style only; the single client works | INFORMATIONAL | T4-03 |
| BE-14 | HTTP semantics | `GET /saved` rewrites the whole saved list and can overwrite a concurrent save | [JobController.ts:327-331](backend/src/controllers/JobController.ts#L327-L331). *Code* | Possible lost bookmark | LOW | T4-04 |
| BE-15 | Abuse, trust | Any new account can post under any company name: an employer at "Tiny Ltd" posted as "Google". It then receives each applicant's email and phone. There is no way to report or hide a listing | [JobController.ts:31-45](backend/src/controllers/JobController.ts#L31-L45), [ApplicationController.ts:134-138](backend/src/controllers/ApplicationController.ts#L134-L138). *Verified* | Fake jobs used to collect contact details | MEDIUM | T8-06 |
| BE-16 | Concurrency | Withdrawing and changing status check first and write later. When run together, 53 of 60 pairs returned a server error and one accepted application was deleted | [ApplicationController.ts:193-195](backend/src/controllers/ApplicationController.ts#L193-L195), [:239-250](backend/src/controllers/ApplicationController.ts#L239-L250). *Verified* | Rare, but the outcome is wrong and applicants get notices for deleted applications | LOW | T4-02 |
| BE-17 | Validation | No upper limit on salary or expiry. A job with salary 1e300 and expiry in the year 9999 was accepted | [JobController.ts:75-105](backend/src/controllers/JobController.ts#L75-L105). *Verified* | One listing can stay first in "Highest salary" for good | LOW | T4-01 |
| BE-18 | Data integrity | Editing a job changes what past applicants see. Title and company were replaced after an application, with no notice | [JobController.ts:228-229](backend/src/controllers/JobController.ts#L228-L229). *Verified* | Applicants lose the record of what they applied for | LOW | T4-05 |
| DB-01 | Transactions | Multi-collection deletes run in parallel without a transaction | [cascade.ts:15-20](backend/src/utils/cascade.ts#L15-L20). *Code* | Leftover records if the database fails midway | LOW | T4-05 |
| DB-02 | Data model | `gender` is required in the wizard, defaults to "male" in the schema, stores "Prefer not to say" as "custom" and is never used | [UserModel.ts:59-63](backend/src/models/UserModel.ts#L59-L63), [ProfileCompleted.tsx:471-483](frontend/src/components/ProfileCompleted.tsx#L471-L483). *Code* | False personal data collected without purpose | MEDIUM | T4-06 |
| DB-03 | Data model | Skills are a comma-separated string on users but an array on jobs; experience is a string | [UserModel.ts:82-89](backend/src/models/UserModel.ts#L82-L89). *Code* | Blocks matching and filtering | LOW | T4-06 |
| DB-04 | Indexing | Index order forces a sort of every open job: 14,664 keys examined for 10 results. `{status, createdAt, expireAt}` needed 14 | [JobModel.ts:155](backend/src/models/JobModel.ts#L155). *Verified*: 18 ms vs under 1 ms at 20,000 jobs | Negligible now, grows with data | LOW | T4-04 |
| DB-05 | Search | Unanchored regex search reads every open job | [JobController.ts:142-145](backend/src/controllers/JobController.ts#L142-L145). *Verified* | Fine at current scale | INFORMATIONAL | T4-04 |
| DB-06 | Integrity | Unique indexes are created silently at startup, and failures are not noticed. Without them, three parallel applications were all accepted | [database.ts:47-48](backend/src/config/database.ts#L47-L48). *Verified* by removing the indexes locally | Duplicate accounts or applications if creation ever fails | LOW | T4-04 |

### Frontend

| ID | Category | Finding | Evidence / File | Impact | Severity | Recommendation |
|---|---|---|---|---|---|---|
| FE-01 | Functional | Wizard submits on "Continue" and skips step 3 | [ProfileCompleted.tsx:666-688](frontend/src/components/ProfileCompleted.tsx#L666-L688). *Verified* | Bio and links cannot be edited | HIGH | T1-09 |
| FE-02 | Error states | A 503 on a job page shows "Job not found… was removed". The edit page says the job "belongs to another employer" | [JobDetails.tsx:92-98](frontend/src/components/JobDetails.tsx#L92-L98), [EditJob.tsx:46-48](frontend/src/components/EditJob.tsx#L46-L48). *Verified* | Users give up on live jobs | MEDIUM | T5-02 |
| FE-03 | Session | Any failure of the profile call counts as signed out | [AuthContext.tsx:95-107](frontend/src/context/AuthContext.tsx#L95-L107). *Verified* | Outage sends users to login | MEDIUM | T1-05 |
| FE-04 | API layer | 31 Axios calls each repeat `withCredentials`; error-message parsing rewritten in several files | `frontend/src`. *Code* | Hard to change; all 31 calls are correct today | LOW | T2-02 |
| FE-05 | Component size | 697-line wizard, 568-line job page, 399-line job form | [ProfileCompleted.tsx](frontend/src/components/ProfileCompleted.tsx), [JobDetails.tsx](frontend/src/components/JobDetails.tsx). *Code* | Hard to review; FE-01 hid here | LOW | T2-03 |
| FE-06 | Duplication | Initials logic ×3, `timeAgo` ×2, user type ×2, delete-job flow ×2; 24 class strings pair accent background with white text | [Profile.tsx:110](frontend/src/components/Profile.tsx#L110), [NotificationBell.tsx:24](frontend/src/components/NotificationBell.tsx#L24). *Code* | Visual and behavioural drift | LOW | T3-02 |
| FE-07 | Navigation | Page scroll is not reset; a job opened from a scrolled list started 461 px down | [App.tsx](frontend/src/App.tsx). *Verified* | Title hidden on arrival | MEDIUM | T5-01 |
| FE-08 | SEO, WCAG 2.4.2 | Every page is titled "DevHunt"; no share tags or job structured data | [index.html](frontend/index.html). *Verified* | Poor tabs, history, sharing and search | MEDIUM | T5-01 |
| FE-09 | Performance | The loading spinner costs 316 KB (84 KB gzip), 46% of a cold `/applications` load; its library uses `eval` | [LoaderAnimation.tsx](frontend/src/components/LoaderAnimation.tsx). *Verified* | Slower first load on weak connections; complicates CSP | LOW | T5-03 |
| FE-10 | Performance | Each bookmark click refetches all applications | [JobDetails.tsx:110-140](frontend/src/components/JobDetails.tsx#L110-L140). *Verified* | Needless requests | LOW | T5-02 |
| FE-11 | Data mismatch | Applications list always shows the generic icon because the API omits `jobCategory` | [ApplicationController.ts:98](backend/src/controllers/ApplicationController.ts#L98). *Verified* | Unfinished look | LOW | T5-04 |
| FE-12 | Labels | A job closed early shows "Closed Jan 7, 2027", a future date | [JobDetails.tsx:406-411](frontend/src/components/JobDetails.tsx#L406-L411). *Verified* | Wrong information | LOW | T5-04 |
| FE-13 | Forms | An expired job cannot be edited without extending it, though the code intends to allow it | [JobForm.tsx:72](frontend/src/components/JobForm.tsx#L72), [:343](frontend/src/components/JobForm.tsx#L343). *Verified* | Typo fixes blocked | LOW | T5-04 |
| FE-14 | Feedback | "Show more jobs" fails silently | [Jobs.tsx:94-96](frontend/src/components/Jobs.tsx#L94-L96). *Code* | Button seems broken | LOW | T5-02 |
| FE-15 | Hygiene | Five class names without CSS, two unused CSS classes, unused exports, imports below code, `HandleChange` vs `handleChange` | [Register.tsx:6-11](frontend/src/components/Register.tsx#L6-L11), [index.css](frontend/src/index.css). *Code* | Noise in review | LOW | T3-03 |
| FE-16 | Structure | Pages sit in `components/`; `UpdateJobs` is "Manage jobs", `ProfileCompleted` is the wizard | `frontend/src/components`. *Code* | Slow onboarding | LOW | T2-03 |
| FE-17 | Access | Settings opens only after the profile is complete. A new user who does not want to give a phone number cannot delete the account or change the password, and the wizard has no logout | [App.tsx:48-52](frontend/src/App.tsx#L48-L52), [App.tsx:55-65](frontend/src/App.tsx#L55-L65). *Verified* | Users are trapped. Someone who chose the wrong role cannot start again with the same email | MEDIUM | T5-05 |
| FE-18 | Performance | Two notification bells are always mounted, one hidden. Every page load and every 60-second check sends two requests | [Navbar.tsx:95](frontend/src/components/Navbar.tsx#L95), [Navbar.tsx:164](frontend/src/components/Navbar.tsx#L164), [EmployerSidebar.tsx:71](frontend/src/components/EmployerSidebar.tsx#L71). *Verified* | Twice the background traffic | LOW | T5-02 |
| ARCH-01 | Shared contract | Categories, enums and length limits are copied by hand between apps ("Keep in step with…") | [categories.ts](backend/src/constants/categories.ts), [job.ts](frontend/src/constants/job.ts). *Code* | Silent drift. The category lists match today | LOW | T2-04 |

### UI/UX and accessibility

| ID | Category | Finding | Evidence / File | Impact | Severity | Recommendation |
|---|---|---|---|---|---|---|
| UI-01 | Layout | Hero search field has 58 px of room for a 177 px placeholder at 1440 px, and none at 1024 px | [HeroSection.tsx:66-98](frontend/src/components/HeroSection.tsx#L66-L98). *Verified* | Main action is cramped or unusable | MEDIUM | T6-02 |
| UI-02 | Consistency | Underlined 12–13 px fields in auth and wizard, boxed 14 px fields elsewhere | [FormFields.tsx:59-81](frontend/src/components/FormFields.tsx#L59-L81). *Verified* | Feels like two products | LOW | T6-03 |
| UI-03 | Hierarchy | Wizard brand is 48 px while the page title is 30 px; the header is a visible pale box on the gradient | [ProfileCompleted.tsx:287-298](frontend/src/components/ProfileCompleted.tsx#L287-L298). *Verified* | Attention goes to the logo | LOW | T6-04 |
| UI-04 | UX | Wizard tells existing users to "finish your profile to unlock the platform", has no cancel, and asks employers for skills, education and availability | [ProfileCompleted.tsx:295-297](frontend/src/components/ProfileCompleted.tsx#L295-L297), [:512-612](frontend/src/components/ProfileCompleted.tsx#L512-L612). *Verified* | Confusing for half the users | MEDIUM | T6-04 |
| UI-05 | Information architecture | "Overview" and "Manage jobs" list the same jobs with different subsets of actions | [JobsOverview.tsx](frontend/src/components/JobsOverview.tsx), [UpdateJobs.tsx](frontend/src/components/UpdateJobs.tsx). *Verified* | Users must learn which page does what | MEDIUM | T6-05 |
| UI-06 | Product gap | "This is what applicants learn about you", but the bio, website and location of an employer profile are never shown | [EmployerAccount.tsx:25](frontend/src/components/EmployerAccount.tsx#L25), [JobController.ts:29](backend/src/controllers/JobController.ts#L29). *Code* | Required effort with no effect | MEDIUM | T6-06 |
| UI-07 | Copy | "Live" on data fetched once; "New roles are posted every day" when the API fails; "power better matches" with no matching feature | [HeroSection.tsx:126-150](frontend/src/components/HeroSection.tsx#L126-L150). *Verified* | Erodes trust | LOW | T6-06 |
| UI-08 | Design system | Arbitrary text sizes, eight radius values, colours outside the tokens | [index.css:3-46](frontend/src/index.css#L3-L46). *Code* | Gradual drift | LOW | T6-01 |
| UI-09 | Polish | Logo mark missing from sidebar, login and wizard; Title Case beside sentence case; unformatted phone; "3-5" without "years"; orphan tile on mobile statistics | Rendered pages. *Verified* | Small unfinished details | LOW | T6-07 |
| UI-10 | Layout | Long text without spaces runs out of the job card, covers the save button and is cut off. The company profile is 2–3 px too wide at 320 px | [JobCard.tsx:32-41](frontend/src/components/JobCard.tsx#L32-L41), [JobDetails.tsx:321-324](frontend/src/components/JobDetails.tsx#L321-L324). *Verified* | One listing can spoil the public job list | LOW | T6-07 |
| UI-11 | Interaction, WCAG 3.2.2 | The applicant status menu acts immediately. Three arrow-key presses sent "reviewed", "accepted" and "rejected" to the applicant, without confirmation or undo | [JobApplicants.tsx:294-306](frontend/src/components/JobApplicants.tsx#L294-L306). *Verified* | A slip tells someone they got the job | MEDIUM | T6-09 |
| UI-12 | Forms | Leaving a half-filled job form loses the work without warning. The currency list shows only flags and codes, and still offers four withdrawn currencies (LTL, MRO, VEF, ZWD) | [JobForm.tsx:28-41](frontend/src/components/JobForm.tsx#L28-L41). *Verified* | Lost work, wrong currency | LOW | T6-10 |
| A11Y-01 | Contrast, 1.4.3 | Accent `#059669`: 3.77:1 on white and under white text, 3.60:1 on the page background, 3.32:1 on soft green. 4.5:1 is needed. axe flagged contrast on 14 of 16 routes | [index.css:9](frontend/src/index.css#L9). *Verified* | Hard to read for low-vision users | MEDIUM | T6-01 |
| A11Y-02 | Labels, 3.3.2 | The phone field has no associated label | [ProfileCompleted.tsx:493-507](frontend/src/components/ProfileCompleted.tsx#L493-L507). *Verified* | Unnamed required field | MEDIUM | T6-08 |
| A11Y-03 | Focus, 2.4.3 | The closed mobile dashboard drawer stays in the Tab order off-screen | [EmployerSidebar.tsx:82-86](frontend/src/components/EmployerSidebar.tsx#L82-L86). *Verified* | Keyboard focus disappears | MEDIUM | T6-08 |
| A11Y-04 | Text size | Wizard shows 29 text elements under 12 px at 390 px; inputs are 12 px | [FormFields.tsx:59-65](frontend/src/components/FormFields.tsx#L59-L65). *Verified* | Hard to read; iOS Safari is known to zoom on inputs under 16 px | MEDIUM | T6-03 |
| A11Y-05 | Semantics, 1.3.1 | Invalid `dl` nesting on job pages; Settings and wizard lack `main`; no skip link | [JobDetails.tsx:559-565](frontend/src/components/JobDetails.tsx#L559-L565), [AccountSettings.tsx:189-193](frontend/src/components/AccountSettings.tsx#L189-L193). *Verified* | Harder screen-reader navigation | LOW | T6-08 |
| A11Y-06 | Keyboard, ARIA | Role picker and account menu declare `radio` and `menu` roles without arrow-key support | [Register.tsx:138-162](frontend/src/components/Register.tsx#L138-L162), [Navbar.tsx:111-143](frontend/src/components/Navbar.tsx#L111-L143). *Verified* (radio) | Announced behaviour is missing | LOW | T6-08 |
| A11Y-07 | Errors, 3.3.1 and 2.2.1 | Login, register and wizard errors appear only in a message that disappears after 2.5 seconds, and no field is marked. In the job form the error was off-screen, and focus stayed on the submit button | [toastContext.ts:14](frontend/src/context/toastContext.ts#L14), [AuthContext.tsx:163-171](frontend/src/context/AuthContext.tsx#L163-L171), [JobForm.tsx:100-107](frontend/src/components/JobForm.tsx#L100-L107). *Verified* | Slow readers and screen-reader users cannot tell what went wrong | MEDIUM | T6-10 |

### Process, operations and documentation

| ID | Category | Finding | Evidence / File | Impact | Severity | Recommendation |
|---|---|---|---|---|---|---|
| QA-01 | Testing | No automated tests | Whole repository. *Repo* | Every change is a gamble | HIGH | T7-01 to T7-04 |
| OPS-01 | CI | Backend is not linted; no tests or dependency audit in CI | [ci.yml](.github/workflows/ci.yml). *Repo* | Defects merge with a green check | MEDIUM | T9-01 |
| OPS-02 | Observability | Plain `console` output; no request logs, request IDs or error tracking | `backend/src`. *Code* | Production faults cannot be traced | MEDIUM | T9-02 |
| OPS-03 | Recovery | No documented backup, restore, rollback, migration or incident steps | Whole repository. *Repo* | Slow, improvised recovery | MEDIUM | T9-03 |
| OPS-04 | Builds | Vercel uses `npm install`, not `npm ci` | [vercel.json:3](vercel.json#L3). *Repo* | Builds are not strictly reproducible | LOW | T9-01 |
| OPS-05 | Configuration | DNS fallback to public resolvers changes DNS for the whole process | [database.ts:19-35](backend/src/config/database.ts#L19-L35). *Code* | Local workaround in production code | LOW | T4-07 |
| OPS-06 | Configuration | The database pool keeps the driver default of 100 connections per serverless instance | [database.ts:47-48](backend/src/config/database.ts#L47-L48). *Code*; the Atlas limit is not verified | Could use up connections during a traffic peak | INFORMATIONAL | T4-07 |
| PROC-01 | Version control | 27 of 54 non-merge commits start with "Done" | `git log`. *Repo* | History explains nothing | LOW | T10-03 |
| PROC-02 | Version control | Recent commits use an author email that is not an email address | `git log`. *Repo* | Work is not credited to the GitHub profile | LOW | T10-03 |
| PROC-03 | Requirements | No acceptance criteria, issues, decision records or PR template in the repository | Whole repository. *Repo* | Intent must be guessed | LOW | T10-02 |
| DOC-01 | Setup | README says Node 18+, but Vite and Mongoose require 20.19+ | [README.md:85](README.md#L85). *Repo* | Setup fails for new developers | MEDIUM | T10-01 |
| DOC-02 | Reference | No API reference (the frontend README points to one), architecture document or screenshots | [frontend/README.md:3](frontend/README.md#L3). *Repo* | Weak onboarding and portfolio value | LOW | T10-01, T10-02 |
| DOC-03 | Licence | README says ISC, but there is no licence file | Repository root. *Repo* | Unclear terms | LOW | T10-01 |

**Totals:** 91 findings: 1 critical · 6 high · 32 medium · 49 low · 3 informational.

---

## 7. UI/UX audit

### Overall impression

The product looks calm and deliberate: one accent colour, a serif display face paired with Montserrat, consistent cards, and written empty states. It does not look amateurish. What holds it back is **consistency between areas** and **legibility**, not a lack of visual ideas.

### Page by page

| Page | Works well | Needs work |
|---|---|---|
| Home | Clear headline, real listings above the fold | Search field too narrow (UI-01); "Live" label (UI-07) |
| Find jobs | Filters in the URL, removable chips, skeletons | "Remote" and salary sort (BE-02, BE-03); 12 contrast failures |
| Job detail | Strong hierarchy, sticky summary, mobile action bar | False "not found" (FE-02); wrong closed date (FE-12); no company information (UI-06) |
| Login, Register | Clean split layout, password toggle | 12 px underlined fields, faint placeholders, no reset link, errors that vanish (A11Y-07) |
| Profile wizard | Live preview, progress, short steps | FE-01, UI-03, UI-04, A11Y-02, A11Y-04. The weakest screen |
| Applications, Saved | Good status wording ("Not selected") | Identical icons (FE-11) |
| Profile | Well grouped | Claims to be what employers see, yet shows gender, which they do not get |
| Settings | Clear danger zone, password re-entry, inline errors | Unreachable until the profile is complete (FE-17); missing `main` |
| Employer overview, Manage jobs | Useful counts and state filters | Two pages for one job (UI-05) |
| Applicants | Expandable profiles, status filters | Decisions sent without confirmation (UI-11); no sorting |
| Statistics | Simple labelled bars | Orphan tile on mobile |
| Post / edit job | Best form in the app: grouped, boxed, inline errors | Errors can be off-screen (A11Y-07); no unsaved-work warning, unclear currency list (UI-12); expired-date block (FE-13) |

### Typography

Two families are used well, but sizes are improvised: 10, 11, 12, 13, 14, 15 and 16 px all appear in body text. Adopt one scale:

| Token | Size / line height | Use |
|---|---|---|
| `caption` | 12 / 16 | Metadata only; the minimum size |
| `label` | 14 / 20, 600 | Labels, buttons, tags |
| `body` | 16 / 24 | Paragraphs and all inputs |
| `title-sm` | 18 / 26 display | Card titles |
| `title` | 24 / 32 display | Section titles |
| `page` | 30 → 36 display | One `h1` per page |
| `hero` | 36 → 60 display | Home only |

Libre Baskerville is loaded in 400 and 700, while headings ask for 600 and render as 700. Use 700 explicitly.

### Colour

Moving text, links and filled buttons from `#059669` to the existing `#047857` lifts contrast from 3.77 to 5.48 on white and from 3.32 to 4.84 on soft green, with no change of identity. Keep `#059669` for decoration. Placeholder text at 50–70% opacity reaches only 1.96–2.71 and needs a solid tone.

### Layout and responsiveness

Spacing, page width and headers are consistent thanks to `PageHeader`. No page scrolled sideways at any tested width, but the page clips its overflow, so very long words are cut off (UI-10). Other issues are the hero search and the mobile statistics grid.

---

## 8. SDLC gap analysis

| Practice | What exists | Gap and risk | What to do here |
|---|---|---|---|
| Requirements | README describes behaviour and rules | No acceptance criteria. Rules stated in the README are not enforced (BE-01) | Issues with acceptance criteria |
| Design | Helpful code comments | No architecture document or decision records; reasons are lost | `docs/architecture.md`, short ADRs |
| Version control | Feature branches, PRs | Meaningless messages; history gives no help in an incident | Conventional commits, small PRs |
| Integrity | `.gitignore` blocks `init` | `main` could be force-pushed; no detection remains in CI | Protected branch, 2FA, verified commits |
| Code review | PRs exist | No evidence of review, template or checklist | PR template and self-review checklist |
| Testing | None | No regression safety | Stage 7 |
| Quality gates | Type check, lint, build | Nothing checks behaviour | Tests as a required check |
| Release | Automatic deploy | No release checks or rollback steps | Short release checklist |
| Operations | Health endpoint | No monitoring, backup or incident process | Stage 9 |
| Maintenance | Lockfiles | Outdated vulnerable packages | Dependabot and monthly review |

---

## 9. Technical debt register

| Debt | Findings | Consequence if left |
|---|---|---|
| No tests | QA-01 | Every other repayment is risky |
| Logic in controllers | BE-11, BE-12 | Rules cannot be tested without HTTP |
| Hand-copied contract | ARCH-01 | Frontend and backend can drift silently |
| No API client | FE-04 | Session and error handling differ by page |
| Large components | FE-05 | Hidden defects such as FE-01 |
| Two form systems | UI-02, A11Y-04 | Every form fix is done twice |
| Duplicate job lists | UI-05, FE-06 | Every employer feature is built twice |
| String skills | DB-03 | Matching requires a migration later |
| RPC-style routes | BE-13 | Renaming becomes harder with every client |

---

## 10. Security assessment

| OWASP Top 10 (2021) area | Assessment |
|---|---|
| A01 Broken access control | **Good.** No bypass found. One business rule is UI-only (BE-01) |
| A02 Cryptographic failures | **Partial.** bcrypt cost 10, HttpOnly cookie, Secure in production; weak signing secret accepted (SEC-14) |
| A03 Injection | **Good.** Operators rejected, search input escaped, React escapes output, profile links restricted to http(s) |
| A04 Insecure design | **Weak.** No recovery flow, no per-account limit, no control over fake listings (BE-15) |
| A05 Misconfiguration | **Partial.** API uses helmet; the static site has no equivalent |
| A06 Vulnerable components | **Weak.** SEC-04 |
| A07 Authentication failures | **Weak.** SEC-02, SEC-03, SEC-09 |
| A08 Integrity failures | **Failed.** SEC-01 |
| A09 Logging and monitoring | **Weak.** OPS-02 |
| A10 SSRF | Not applicable: the server fetches no user-supplied URLs |

**Most realistic attack paths**

1. *Repository to production.* An attacker with write access replaces `main` again; the next pull or Vercel build runs their code with production secrets. Mitigation: T1-01, T1-02, T1-10.
2. *Forged login.* An attacker registers, guesses a short signing secret offline from their own cookie, and signs in as any employer whose ID appears on a public job. Mitigation: T1-02, T4-07.
3. *Fake employer.* An attacker posts a job under a known company name and collects applicants' emails and phone numbers. Mitigation: T8-01, T8-06.
4. *Password guessing.* An attacker uses the timing difference to find usernames, then varies URL case to guess without limit. Mitigation: T1-03, T8-04.

There are no file uploads, payments or webhooks to assess.

---

## 11. Testing gap analysis

| Check | Result |
|---|---|
| Backend and frontend type check | Pass |
| Frontend ESLint | Pass |
| Production build | Pass, with a warning about `eval` in `lottie-web` |
| Backend lint | Not configured |
| Automated tests | None exist |
| `npm audit` | Fails in all three packages |

**Coverage needed first, by risk**

1. *API integration:* registration, login, rate limit, role and ownership matrix, apply once, closed and expired jobs, status changes, cascades.
2. *Unit:* salary and expiry validation, payload building, `safeNextPath`, `safeUrl`, job state, date helpers.
3. *Component:* wizard steps, job form errors, job page error states.
4. *End to end:* seeker journey, employer journey, edit profile, keyboard-only modal use.
5. *Accessibility:* axe in the end-to-end run.

---

## 12. Production readiness

| Requirement | Ready | Blocking work |
|---|---|---|
| Trustworthy source and build | No | T1-01, T1-02, T1-10 |
| Secrets known to be private | No | T1-02 |
| Protected authentication | No | T1-03, T4-07, T8-01 |
| Users can leave and know how data is used | No | T5-05, T8-07 |
| Protection against fake listings | No | T8-06 |
| Patched dependencies | No | T1-04 |
| Core flows correct | No | T1-09, T1-06 to T1-08 |
| Regression safety | No | T7-01 to T7-05, T9-01 |
| Monitoring and recovery | No | T9-02, T9-03 |
| Authorization | Yes | None |
| Responsive UI | Yes | UI-01 recommended |

---

## 13. Final verdict

DevHunt shows real engineering judgment in places many portfolio projects neglect: authorization is enforced on the server, input is allow-listed, sessions are revoked on password change, and the interface handles loading, empty and error states. That foundation is worth keeping, and a rewrite would be a mistake.

A demanding reviewer would still stop at three things: a repository whose main branch has been hijacked repeatedly, a complete absence of tests, and a commit history that says "Done". None of these is hard to fix, and together they matter more than any refactoring.

With Stages 1, 7 and 9 complete and the confirmed defects closed, the project would reasonably move from **50 to the mid-70s**. This is a judgment, not a measurement. Standards such as ISO/IEC 25010, OWASP and WCAG 2.2 AA were used as guidance; this review is not a certification.

---

## 14. Second-pass review

The first version of this report was reviewed as if someone else had written it. The backend, the configuration and nearly all frontend components were read again, and every new suspicion was tested locally before it was added.

**Verdict on the first version.** Its confirmed defects were real, and none had to be withdrawn. It was weaker in three ways: it understated the repository attack, it missed most risks of *misuse* as opposed to *malfunction*, and it rated structural preferences too highly.

| Question | Result |
|---|---|
| Overlooked parts of the codebase? | **Yes.** The Git history before November, the effect of route guards on new users, applicant status changes, and duplicate notification requests |
| Generic recommendations? | **Some.** API versioning, a full service layer and splitting every large file were not justified by evidence. They were reduced or dropped |
| Wrong classifications? | **Yes.** 13 findings lowered, 1 raised (below) |
| Missed security or business risks? | **Yes.** SEC-14, SEC-15, BE-15 to BE-18, DB-06, PRIV-01 |
| Overlooked UI problems? | **Yes.** UI-10 to UI-12, A11Y-07, FE-17 |
| Unnecessary complexity? | **Yes.** Transactions, soft deletion, a shared package and database-backed limits on search were replaced with simpler options |
| Missing tasks? | **Yes.** 8 added |
| Weak acceptance criteria? | **Yes.** 17 tasks were rewritten or tightened |

### Corrections to the first version

- **The attack is older and larger.** It began in August, not November, and involved 12 rewritten commits, not 8. The check first recommended (is the committer `GitHub`?) would have missed four of them. T1-01 now uses a stronger one.
- **"Scan the machine" was too weak.** T1-01 now recommends rebuilding it.
- **An exaggerated example.** The 10.2 MB response assumed 20,000 jobs for one employer. A realistic 500 applicants produce 0.8 MB, so BE-09 is now LOW.
- **A recommendation that did not work.** The proposed `shared/` folder fails to compile with the backend's `rootDir` setting (TS6059). T2-04 now uses a comparison test.
- **An ordering mistake.** T9-02 was planned before a task it depended on.
- **A check that could mislead.** Pages clip their overflow, so "no horizontal overflow" could hide cut-off text. The check was repeated by measuring the text itself, which confirmed the result for normal content.

### Changed severities

| Change | Findings | Reason |
|---|---|---|
| Lowered | BE-09, DB-01 | Needs unusual volume, or a database failure at the wrong moment |
| Lowered | BE-11, FE-04, FE-05, FE-06, ARCH-01 | Costs maintenance time, but causes no fault today |
| Lowered | BE-13 (to informational) | A naming preference, not a defect |
| Lowered | FE-09, UI-02, UI-03, PROC-01, DOC-02 | Real, but no user is blocked |
| Raised | SEC-13 | A second documented option weakens the same protection |

### Tested in the second pass without finding a problem

- Ten crafted return paths after login: none left the site.
- Lockfiles: all 604 entries come from the official npm registry and have integrity hashes.
- Installed packages: 390 checked, all match the lockfiles.
- Git hooks, editor tasks, fonts and images: nothing suspicious found.
- Browser console: no script errors on any page.
