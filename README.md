# KAAMLY — Local Job & Skill Matching Portal

KAAMLY connects daily-wage workers with local employers for daily, weekly, temporary and
contract work. Workers build a simple profile, see jobs near them with a match percentage and
apply in one tap. Employers post work, review applicants and hire.

Built as a complete full-stack application: React + Vite frontend, Express REST API and SQLite
database, with JWT authentication, role-based access, notifications, secure messaging, ratings,
reports and an admin moderation dashboard.

---

## 1. Demo accounts

The database is seeded automatically the first time the server starts. These accounts are for
local demonstration only — change the passwords before any real use.

| Role     | Email                 | Password      |
| -------- | --------------------- | ------------- |
| Worker   | `worker@kaamly.com`   | `Worker@123`  |
| Employer | `employer@kaamly.com` | `Employer@123` |
| Admin    | `admin@kaamly.com`    | `Admin@123`   |

Extra demo accounts (all `Worker@123` / `Employer@123`):

- Workers: `lakshmi@kaamly.com`, `suresh@kaamly.com`, `anita@kaamly.com`, `imran@kaamly.com`
- Employers: `hr@greenleaf.in`, `manager@urbanbite.in`, `logistics@speedway.in`, `farms@kaamly.com`

Admin accounts **cannot** be created from the public registration page.

---

## 2. Tech stack

**Frontend**

- React 18 + Vite
- React Router DOM 6
- Axios
- Lucide React icons
- Plain CSS3 with design tokens (no CSS framework)

**Backend**

- Node.js + Express 4
- SQLite via `better-sqlite3` (automatic fallback to Node's built-in `node:sqlite` or `bun:sqlite` if the native module is unavailable)
- JWT authentication (`jsonwebtoken`)
- bcrypt password hashing (`bcryptjs`)
- Multer for profile photo / logo uploads
- Request validation, centralized error handling, role middleware

---

## 3. Requirements

- Node.js **18 or newer** and npm (recommended), or [Bun](https://bun.sh) 1.1+
- macOS, Windows or Linux
- No paid services, API keys or internet connection are required at runtime

---

## 4. Installation

Open the project folder in VS Code and use the integrated terminal.

```bash
# 1. Root tooling (runs both apps together)
npm install

# 2. Backend + frontend dependencies
npm run install:all

# 3. Optional: create the backend environment file
cp server/.env.example server/.env
```

The default `.env` works out of the box. Only change `JWT_SECRET` for anything beyond local use.

### Using Bun instead of npm

```bash
bun install
cd server && bun install && cd ..
cd client && bun install && cd ..
```

---

## 5. Running the app

### Option A — one command (recommended)

```bash
npm run dev
```

- Frontend: <http://127.0.0.1:5173>
- API: <http://127.0.0.1:5000/api/health>

### Option B — two terminals

```bash
# terminal 1
cd server
npm run dev

# terminal 2
cd client
npm run dev
```

The Vite dev server proxies `/api` and `/uploads` to the Express server, so open only
<http://127.0.0.1:5173>.

### With Bun

```bash
bun run dev:bun
```

### Production build (single port)

```bash
npm run build      # builds the React app into client/dist
npm start          # Express serves the API and the built app on :5000
```

### Deploy to Vercel

The repo ships a Vercel configuration (`vercel.json` + `api/index.js`): the React build is
served as static files and the Express API runs as a single Vercel Function.

```bash
npx vercel login
npx vercel link                                  # create/link the project
npx vercel env add JWT_SECRET production         # paste a long random string
npx vercel --prod
```

> **Storage warning — read before sharing a link.** Vercel Functions have a read-only
> filesystem; only `/tmp` is writable, it belongs to a single instance, and it is lost when
> that instance stops. `vercel.json` therefore sets `DB_FILE=/tmp/kaamly.db` and
> `UPLOAD_DIR=/tmp/kaamly-uploads`, and the API seeds the demo data on a cold start. That
> makes the deployment a **demo environment**: registered accounts, posted jobs, messages and
> uploaded photos can disappear, and two concurrent instances each keep their own database.
> Vercel documents this limitation for SQLite explicitly.
>
> For a deployment that keeps data, replace SQLite with a hosted database — Turso/libSQL keeps
> the SQL syntax, Neon/Postgres needs the queries ported — and move uploads to object storage
> (S3, R2, Blob), then set `DB_FILE`/`UPLOAD_DIR` equivalent variables. The Express app, routes
> and `vercel.json` stay the same.

Useful environment variables (Project → Settings → Environment Variables):

| Variable | Purpose |
| -------- | ------- |
| `JWT_SECRET` | **Required** for any shared deployment; without it the public development secret is used |
| `DB_FILE` | SQLite path — `/tmp/kaamly.db` on Vercel |
| `UPLOAD_DIR` | Upload folder — `/tmp/kaamly-uploads` on Vercel |
| `SEED_ON_START` | `false` to start with an empty database |
| `CLIENT_ORIGIN` | Extra allowed CORS origins, comma separated |

---

## 6. Project structure

```
kaamly/
├── package.json              # root scripts (concurrently)
├── vercel.json               # static client + Express function deployment
├── api/index.js              # Vercel serverless entry (exports the Express app)
├── README.md
├── server/                   # Express REST API
│   ├── server.js             # listener for local/self-hosted runs
│   ├── app.js                # Express app: middleware, routes, SPA fallback
│   ├── config/               # environment + domain constants (categories)
│   ├── database/
│   │   ├── connection.js     # SQLite driver selection + transaction helper
│   │   ├── schema.sql        # tables, indexes, constraints
│   │   ├── index.js          # schema bootstrap
│   │   └── seed.js           # demo data + CLI (`--force`)
│   ├── middleware/           # auth/roles, validation errors, uploads
│   ├── controllers/          # one file per API group
│   ├── routes/               # /api/* route definitions + validation schemas
│   ├── services/             # matching, notifications, jobs, reviews, stats
│   ├── utils/                # ApiError, JWT, bcrypt, mappers, pagination
│   └── uploads/              # uploaded photos and logos
└── client/                   # React + Vite app
    └── src/
        ├── components/       # reusable UI (Button, JobCard, Modal, ...)
        ├── pages/            # public, worker, employer, admin, shared
        ├── layouts/          # PublicLayout, DashboardLayout
        ├── context/          # Auth, Language, Toast providers
        ├── services/         # Axios client + typed endpoint groups
        ├── hooks/            # useApi, useDebounce, notifications, titles
        ├── utils/            # formatting, i18n dictionaries
        ├── assets/           # hero illustration
        └── styles/           # global.css + dashboard.css
```

---

## 7. Feature checklist

### Public

- Landing page with hero, search, 14 categories, how it works, why KAAMLY, live statistics
- Job search by keyword, city, area, PIN code, category, skill and minimum daily pay
- Job details with employer card, verified badge, skills, similar jobs
- Register / login, About, Contact (messages stored in the database), Privacy, Terms
- Language switcher: English, हिन्दी, ಕನ್ನಡ (saved per account)

### Worker

- Dashboard: welcome, profile completion %, real counters, recommended jobs, recent applications, notifications
- Profile: photo upload, personal details, location, preferred area, experience, expected salary, multi-skill picker
- Job search, apply with a note, save/remove favourites, withdraw pending applications
- Application tracking: pending / accepted / rejected / withdrawn
- Secure messaging with employers, notifications, reviews of employers

### Employer

- Dashboard: jobs posted, active jobs, applications, pending, accepted workers, recent applications
- Business profile with logo, verification request, rating and reviews
- Post, edit, close, complete and delete jobs; applicant counts per job
- Applicant review with worker profile, skills, experience, rating; accept / reject; message; review after completion
- Worker directory to browse available workers

### Admin

- Dashboard with platform counters, pending reports, verification queue, activity feed
- Manage workers and employers, block/unblock accounts, verify or reject businesses
- Manage all jobs, remove fake or inappropriate posts
- View all applications, resolve or dismiss reports, read contact messages

### Special features

- **Smart matching** — rule-based score (skills 40, location 25, category 15, salary 10, experience 10)
- **Notifications** — new matching jobs, application received/accepted/rejected/withdrawn, messages, reviews, verification, moderation
- **Messaging** — conversations only between an applicant and the employer of that job
- **Verified employers** — admin-reviewed badge shown on every job card and detail
- **Ratings** — only after a job is completed, one review per relationship per job
- **Reports** — fake jobs, fraudulent employers, bad accounts, with an admin queue

---

## 8. Database

SQLite file: `server/database/kaamly.db` (created automatically, ignored by git).

Tables: `users`, `worker_profiles`, `employer_profiles`, `skills`, `worker_skills`, `jobs`,
`job_skills`, `applications`, `saved_jobs`, `notifications`, `conversations`, `messages`,
`reviews`, `reports`, plus `activity_logs` (admin feed) and `contact_messages` (contact form).

All tables use primary keys, foreign keys with cascade rules, unique constraints
(e.g. one application per worker per job, one review per relationship, unique email),
indexes on the columns used for filtering, and ISO-8601 `created_at` / `updated_at` timestamps.

### Reset or reload demo data

```bash
npm run seed        # only seeds when the database is empty
npm run db:reset    # wipes and reloads all demo data
```

To start completely fresh, delete `server/database/kaamly.db*` and restart the server.

---

## 9. API overview

All endpoints are under `/api`. Protected routes expect `Authorization: Bearer <token>`.

| Group | Endpoints |
| ----- | --------- |
| Auth | `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `PUT /auth/me`, `PUT /auth/password`, `DELETE /auth/me` |
| Workers | `GET/PUT /workers/me`, `PUT /workers/me/skills`, `POST /workers/me/avatar`, `GET /workers/me/dashboard`, `GET /workers/me/recommended`, `GET /workers`, `GET /workers/:id` |
| Employers | `GET/PUT /employers/me`, `POST /employers/me/verification`, `POST /employers/me/logo`, `GET /employers/me/dashboard`, `GET /employers/:id` |
| Jobs | `GET /jobs`, `GET /jobs/mine`, `GET /jobs/:id`, `POST /jobs`, `PUT /jobs/:id`, `PATCH /jobs/:id/status`, `DELETE /jobs/:id`, `GET /jobs/:id/applicants` |
| Applications | `POST /applications`, `GET /applications/mine`, `GET /applications/:id`, `PATCH /applications/:id/withdraw`, `PATCH /applications/:id/status` |
| Saved jobs | `GET /saved-jobs`, `POST /saved-jobs`, `DELETE /saved-jobs/:jobId` |
| Notifications | `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`, `DELETE /notifications/read` |
| Messages | `GET /messages/conversations`, `POST /messages/conversations`, `GET /messages/conversations/:id`, `POST /messages/conversations/:id/messages`, `PATCH /messages/conversations/:id/read` |
| Reviews | `POST /reviews`, `GET /reviews/me`, `GET /reviews/reviewable`, `GET /reviews/user/:id` |
| Reports | `POST /reports`, `GET /reports/mine` |
| Admin | `GET /admin/stats`, `/admin/users`, `/admin/jobs`, `/admin/applications`, `/admin/reports`, `/admin/activities`, `/admin/contact-messages` and their moderation `PATCH`/`DELETE` actions |
| Meta | `GET /meta/categories`, `/meta/skills`, `/meta/locations`, `/meta/stats`, `POST /meta/contact` |

Responses use `{ success, data }` or `{ success: false, message, errors? }`.

---

## 10. How matching works

Every open job is scored out of 100 for the signed-in worker (`server/services/matchingService.js`):

| Signal | Weight | Rule |
| ------ | ------ | ---- |
| Skills | 40 | share of the job's required skills the worker has |
| Location | 25 | PIN code match 25, area match 25, preferred area 22, same city 15 |
| Category | 15 | one of the worker's skill categories equals the job category |
| Salary | 10 | job daily pay ÷ expected daily pay (≥100% = full, 85% = 8, 70% = 6, 50% = 3.5) |
| Experience | 10 | profile years or years in the matching skills (5+ = full) |

Salaries are normalised to a daily figure, so weekly, monthly and fixed jobs compare fairly.
No external AI service is used.

---

## 11. Testing the full workflow manually

1. Log in as `worker@kaamly.com` → dashboard shows recommendations and real counters.
2. Open **Find Jobs**, filter by Whitefield / Construction, open a job and apply.
3. Log in as `employer@kaamly.com` → **Manage Jobs** → **Applicants** → accept the application.
4. Sign back in as the worker → **Notifications** shows the acceptance; **My Applications** shows "Accepted".
5. Open **Messages** on either account and reply — the conversation is shared between both.
6. As the employer, mark the job **completed**, then leave a review for the worker.
7. As the worker, leave a review for the employer (only available on completed work).
8. Report a job from its detail page, then log in as `admin@kaamly.com` → **Reports** and resolve it.
9. As admin, block a user, verify `manager@urbanbite.in`, remove a job.

There is also an automated API smoke test used during development (`/tmp/kaamly-api-test.mjs`,
not shipped) covering 48 checks across auth, roles, applications, messaging, moderation and reviews.

---

## 12. Security notes

- Passwords hashed with bcrypt (10 rounds); never returned by the API.
- JWT signed with `JWT_SECRET`, 7-day expiry, attached via Axios interceptor.
- Role middleware protects every worker/employer/admin endpoint; ownership is checked on jobs,
  applications, conversations and profiles.
- Input validated on the client and again on the server (types, lengths, enums, PIN code, email).
- Blocked accounts are rejected on login and on every authenticated request.
- Uploads limited to JPG/PNG/WEBP/GIF under 3 MB with generated filenames.
- Duplicate applications, applying to closed jobs, duplicate reviews and duplicate reports are blocked.
- SQL uses bound parameters everywhere.

Before deploying publicly: set a strong `JWT_SECRET`, put the API behind HTTPS, add rate limiting
and move uploads to object storage.

---

## 13. Notes and troubleshooting

- **Port already in use** — change `PORT` in `server/.env` and update `client/vite.config.js` proxy targets.
- **`better-sqlite3` build failure** — the app automatically falls back to `node:sqlite` (Node 22+)
  or `bun:sqlite`. You can also remove the package; nothing else changes.
- **Images not loading** — uploads are stored in `server/uploads` and served from `/uploads`.
  Make sure the backend is running before opening the client.
- **Reset a forgotten demo password** — run `npm run db:reset` (this wipes all data).
- **Node version** — Node 18+ is required by Vite 6; Node 22+ gives the built-in SQLite fallback.
- The long legal/About paragraphs are written in English by design; navigation, buttons, labels,
  forms, statuses and messages are translated into Hindi and Kannada and the dictionaries in
  `client/src/utils/i18n*.js` are easy to extend.
