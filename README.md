# Sweety — Blood Glucose Tracker

A simple full-stack app to log up to 4 blood glucose readings a day and check daily, month-to-date, and monthly reports.

Built with **Node.js**, **Express**, **PostgreSQL**, and **React (Vite)**.

## What's Included

- **Auth**: Sign up and log in with email/password (`bcryptjs` hashing + JWT). Users only see their own readings.
- **Readings CRUD**: Add, view, edit, and delete readings with date, time slot (`Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`), and value in mg/dl.
- **Validation** (enforced on both frontend and backend):
  - Value required
  - Whole number between `40` and `600` mg/dl
  - One reading per slot per day
  - Maximum `4` readings per day
  - No future dates
- **Reports**: Highest, lowest, average (1 decimal), and count for:
  - Daily (selected date, lists each reading with its slot)
  - Month-to-date (1st of month to selected date)
  - Monthly (full previous month)
  - Empty state shown when there are no readings
- **Bonus features done**:
  - Pagination on `GET /api/readings?page=1&limit=20`
  - Line chart of monthly readings using Recharts

## Setup

### 1. Install dependencies
```bash
npm run install:all
```

### 2. Environment variables
Copy the example files and fill in your values (never commit `.env` files):

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

Variables needed (see `.env.example`):
- `PORT` — API port (default `5000`)
- `NODE_ENV` — `development` or `production`
- `DATABASE_URL` — PostgreSQL connection string
- `JWT_SECRET` — secret string for signing tokens
- `JWT_EXPIRES_IN` — token expiry (default `7d`)
- `CLIENT_URL` — frontend URL for CORS (default `http://localhost:5173`)
- `VITE_API_URL` — API base path for the frontend (default `/api`)

### 3. Database setup & seed
Make sure PostgreSQL is running and the database exists, then run:

```bash
npm run db:migrate
npm run db:seed
```

Demo login created by the seed script:
- **Email**: `demo@sweety.app`
- **Password**: `Sweety@123`

It adds readings for the entire previous month and month-to-date, leaving today's 4th slot open so you can test adding one right away.

### 4. Run the app
Open two terminals from the root folder:

```bash
npm run dev:server   # http://localhost:5000
npm run dev:client   # http://localhost:5173
```

### 5. Run tests
Tests cover validation rules, date ranges, auth/hashing, user isolation, pagination, and reports. They use `pg-mem`, so you don't need Postgres running for tests:

```bash
npm test
```

Production build check for the frontend:
```bash
npm run build:client
```

## API Overview

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | No | Create account |
| POST | `/api/auth/login` | No | Log in, returns JWT |
| GET | `/api/auth/me` | Yes | Current user info |
| GET | `/api/readings?page=1&limit=20&date=` | Yes | Paginated readings |
| POST | `/api/readings` | Yes | Add a reading |
| PUT | `/api/readings/:id` | Yes | Update a reading |
| DELETE | `/api/readings/:id` | Yes | Delete a reading |
| GET | `/api/reports?date=YYYY-MM-DD` | Yes | Daily, MTD, and previous month reports |

## Screenshots

| Login | Dashboard |
| --- | --- |
| ![Login](screenshots/01-login.png) | ![Dashboard](screenshots/02-dashboard.png) |

| Validation | Paginated Readings |
| --- | --- |
| ![Validation](screenshots/03-validation.png) | ![Readings](screenshots/04-readings.png) |

**Reports & Recharts Trend**
![Reports](screenshots/05-reports.png)

## Notes

**Assumptions**
- Slots are stored as fixed keys (`morning_fasting`, `after_breakfast`, `after_lunch`, `after_dinner`) with a Postgres `CHECK` constraint and a `UNIQUE (user_id, reading_date, slot)` constraint to prevent duplicates even under concurrent requests.
- If a date already has 4 readings and someone tries to add another, the API returns `"You can add only 4 readings per day."` If it has 1–3 readings and a slot is repeated, it returns `"You already have <a/an> <Slot> reading for this date."`
- Dates are stored as Postgres `DATE` values and read as plain `YYYY-MM-DD` strings so timezones don't shift days. Future-date checks compare against the server's local date.
- Used `bcryptjs` instead of native `bcrypt` so `npm install` works cleanly on Windows without build tools. It still produces standard bcrypt hashes.
- The `In range` / `Elevated` / `High` labels and chart lines (`70` / `180`) are just visual guides, not medical advice.

**What I'd improve with more time**
- Switch JWT storage from `localStorage` to `HttpOnly` cookies with refresh tokens.
- Pass the user's timezone from the browser so future-date checks work accurately for users anywhere.
- Add React Testing Library tests for the reading form and error states.
- Add rate limiting, `helmet`, and CSV export for sharing logs with a doctor.
