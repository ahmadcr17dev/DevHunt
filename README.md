# DevHunt

**A focused job board for developers and the teams hiring them.**

Job seekers search for jobs, save the ones they like, apply with a cover letter and track every application. Employers post jobs, review applicants' full profiles and move them through a simple hiring pipeline. Both sides get in-app notifications when something changes.

---

## About the project

Most job boards are crowded and generic. DevHunt keeps things small and clear: it covers IT jobs only, uses two account types and gives each one a short path to what it needs.

Every job, and every user's profile domain, belongs to one of 15 IT categories: frontend, backend, full stack, mobile, DevOps & cloud, data science & AI, data engineering & analytics, cybersecurity, QA & testing, UI/UX design, game development, embedded systems & IoT, database administration, networking & IT support, and IT project management. The server rejects anything else.

| | Job seeker | Employer |
| --- | --- | --- |
| **Main goal** | Find a job and apply | Fill a position |
| **Home page** | Job search | Employer dashboard |
| **Key actions** | Search, filter, save, apply, withdraw | Post, edit, open/close, review applicants |
| **Keeps track of** | Saved jobs, application status | Listings, applicants, hiring statistics |

## How it works

### 1. Sign up and set up a profile
Users register with a username, email and password, and choose whether they are a **job seeker** or an **employer**. The account type is fixed after sign-up, so a job seeker can't turn into an employer later or the other way around.

A three-step profile wizard then collects the details the other side will see: name, location, title, skills, experience, a short bio and links. Employers also add their company name. Users who haven't finished their profile are sent back to the wizard before they can use the rest of the app.

### 2. Job seekers find and apply
- **Search and filter.** Search by keyword (title, company, skills) and by location, filter by job type, category and work type (remote, onsite or hybrid), and sort by newest or highest salary. Results load page by page.
- **Save for later.** Bookmark any job and come back to it from the **Saved** page.
- **Apply.** Send an application with an optional cover letter. You can apply to each job only once, and closed or expired jobs don't accept applications.
- **Track.** The **Applications** page shows the status of every application: *pending*, *reviewed*, *accepted* or *rejected*. Applications that are still pending can be withdrawn.

### 3. Employers post and hire
- **Post jobs.** Add the title, company, location, work type, salary range and currency, skills, description, responsibilities, requirements and an expiry date.
- **Manage listings.** Edit a job, open or close it with one switch, or delete it. A job stops accepting applications when it is closed or when its expiry date passes.
- **Review applicants.** See each applicant's contact details, skills, experience, bio, links and cover letter. Filter applicants by status and update their status as hiring moves forward.
- **Statistics.** See counts of open, closed and expired jobs, applications broken down by status, and which jobs attract the most applicants.

### 4. Everyone stays informed
A notification bell shows updates as they happen:

- an employer is told when **someone applies** to one of their jobs
- a job seeker is told when **their application status changes**
- job seekers with active applications are told when **a job they applied to is closed**

Clicking a notification goes straight to the related page. The bell checks for updates every minute while the tab is open.

### 5. Manage your account
The **Settings** page (in the navbar for job seekers, in the dashboard sidebar for employers) lets users:

- **Change their password.** The current password is required. Every other device signed in to the account is signed out; the current one stays signed in.
- **Delete their account.** The password is required again. Deleting an employer account also deletes every job they posted and all applications to those jobs. Deleting a job seeker account deletes their applications.

### Behind the scenes
- **Sessions.** After login, the server sets a secure, HTTP-only cookie holding a signed token (JWT). Page scripts can't read this cookie, which protects the session from cross-site scripting attacks. Sessions last 7 days.
- **Permissions.** Every request is checked on the server. Only employers can post or manage jobs, and only the owner of a job can see its applicants. Only job seekers can save jobs and apply.
- **Data safety.** The server only accepts known fields with the right types. It escapes search text, validates emails and profile links, hashes passwords with bcrypt and limits repeated login attempts.
- **Clean-up.** Deleting a job also removes its applications, its notifications and every saved copy of it. Old notifications expire on their own after 90 days.
- **One deployment.** The React app and the API are served from the same domain on Vercel, with the API running as a serverless function. This keeps cookies first-party and needs no separate API host.

## Tech stack

| Area | Technology | Used for |
| --- | --- | --- |
| **Frontend** | [React 19](https://react.dev) + [TypeScript](https://www.typescriptlang.org) | The user interface, written with type checking |
| | [Vite](https://vite.dev) | Dev server and production build (pages load in separate chunks for speed) |
| | [Tailwind CSS v4](https://tailwindcss.com) | Styling with a small set of design colours and fonts |
| | [React Router 7](https://reactrouter.com) | Pages, protected routes and role-based redirects |
| | [Axios](https://axios-http.com) | Calling the API, with cookies included |
| | react-icons, lottie-react, react-phone-input-2, world-currencies | Icons, loading animation, phone number input, currency list |
| **Backend** | [Node.js](https://nodejs.org) + [Express 5](https://expressjs.com) + TypeScript | The REST API |
| | [Mongoose](https://mongoosejs.com) | Data models, validation and queries |
| | [jsonwebtoken](https://github.com/auth0/node-jsonwebtoken) + cookie-parser | Signed login sessions in HTTP-only cookies |
| | [bcrypt](https://github.com/kelektiv/node.bcrypt.js) | Password hashing |
| | [helmet](https://helmetjs.github.io) + cors | Security headers and allowed origins |
| **Database** | [MongoDB Atlas](https://www.mongodb.com/atlas) | Users, jobs, applications and notifications |
| **Hosting** | [Vercel](https://vercel.com) | The static frontend, plus the Express API as a serverless function |
| **Quality** | ESLint, TypeScript strict mode | Catching mistakes before they ship |
| | GitHub Actions | Malware guard, lint and build on every PR |

## Getting started

**You'll need:** Node.js 18+, npm, and a MongoDB Atlas cluster (or a local MongoDB).

1. **Install dependencies**

   ```bash
   cd backend && npm install
   cd ../frontend && npm install
   ```

2. **Configure the backend.** Create `backend/.env`:

   ```env
   PORT=5000
   MONGO_URI=mongodb+srv://<user>:<password>@<cluster>.mongodb.net/devhunt?retryWrites=true&w=majority
   JWT_TOKEN=<a long random secret>
   CLIENT_URL=http://localhost:5173
   NODE_ENV=development
   # Optional, if your network can't reach MongoDB (querySrv ECONNREFUSED):
   # DNS_SERVERS=8.8.8.8,1.1.1.1
   ```

   In Atlas, allow your IP under **Network Access**. URL-encode special characters in the password, for example `$` becomes `%24`.

   The frontend needs no `.env`. In development, Vite forwards `/api` requests to the backend.

3. **Run both apps** in two terminals:

   ```bash
   cd backend && npm run dev     # API on http://localhost:5000
   cd frontend && npm run dev    # App on http://localhost:5173
   ```

   When the API is ready, its terminal shows `MongoDB Connect: ...`.

## Continuous integration

GitHub Actions (`.github/workflows/ci.yml`) runs on every pull request and every push to `main`:

1. **Malware guard** (`scripts/check-malware.sh`). This repository was infected more than once by injected `init` scripts. The guard fails if an `init` file, a `node init` npm script, or code hidden after a long run of spaces appears. Nothing is installed until it passes. You can run it locally with `bash scripts/check-malware.sh`.
2. **Backend:** the TypeScript build, which also type-checks the code.
3. **Frontend:** ESLint and the production build.

## Deployment

The project deploys to **Vercel** as a single project: `vercel.json` builds the frontend and sends `/api/*` requests to the Express app.

In the Vercel project settings, set these environment variables:
- `MONGO_URI`
- `JWT_TOKEN`
- `CLIENT_URL`, your site's address, for example `https://your-app.vercel.app`
- `NODE_ENV=production`

To let preview deployments call the API, also set `VERCEL_PREVIEW_PREFIX` to your project's URL prefix.

## License

ISC
