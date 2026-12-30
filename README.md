# Sweety — Blood Glucose Tracker

Sweety is a full-stack web application built with **Node.js, Express, PostgreSQL, and React (Vite)** that helps diabetes patients log up to 4 blood glucose readings per day and review daily, month-to-date, and monthly reports.

## Features

### Core Requirements
- **Authentication**: Register with name, email, and password; log in with JWT sessions. Passwords are hashed using `bcrypt` (`bcryptjs`), never stored in plain text. Every query is strictly scoped to the authenticated user.
- **Readings Management (CRUD)**: Add, view, edit, and delete readings with date, time slot (`Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`), and value in `mg/dl`.
- **Validation (Frontend + Backend)**:
  - Value is required → `"Please enter a glucose value."`
  - Value must be a whole number between 40 and 600 → `"Value must be between 40 and 600 mg/dl."`
  - Only one reading per slot per day → `"You already have an After lunch reading for this date."`
  - Maximum 4 readings per day → `"You can add only 4 readings per day."`
  - Date cannot be in the future → `"Date cannot be in the future."`
- **Reports**: Select any date (up to today) to view **highest**, **lowest**, **average** (rounded to 1 decimal place), and **reading count** for:
  - **Daily** (selected date, including the ordered list of readings with their slots)
  - **Month-to-date** (1st of the selected month to the selected date)
  - **Monthly** (entire previous month, handling year rollovers and leap years)
  - Friendly empty states whenever a period has no readings.

### Bonus Features Included
- **Pagination** on `GET /api/readings?page=1&limit=20` with page size controls (`10`, `20`, `50`), page indicator, total count, and date filter.
- **Charts** using **Recharts**: responsive line chart of glucose readings across Month-to-date or Previous month, with interactive tooltip, slot filter, and subtle reference guides (`70` and `180 mg/dl`).

---

## Tech Stack

- **Backend**: Node.js, Express, PostgreSQL (`pg`), `bcryptjs`, `jsonwebtoken`, `cors`, `dotenv`
- **Frontend**: React 18, Vite, Recharts, Lucide Icons
- **Testing**: Node.js built-in test runner (`node:test`), `supertest`, `pg-mem`

---

## Project Structure

```text
sweety/
├── server/
│   ├── src/
│   │   ├── config/          # Environment loader & PostgreSQL pool
│   │   ├── constants/       # Meal slot definitions & limits
│   │   ├── controllers/     # Auth, Readings, Reports handlers
│   │   ├── db/              # schema.sql, migrate.js, seed.js
│   │   ├── middleware/      # JWT auth & error handling
│   │   ├── routes/          # Express routers
│   │   ├── utils/           # Date & validation helpers
│   │   ├── app.js           # Express app factory
│   │   └── index.js         # Server entry point
│   ├── tests/               # Unit & API integration tests
│   └── .env.example
├── client/
│   ├── src/
│   │   ├── api/             # Fetch wrapper with JWT header
│   │   ├── components/      # Navbar, Modal, Reports, Chart, Pagination
│   │   ├── context/         # AuthContext
│   │   ├── pages/           # Auth, Dashboard, Readings, Reports
│   │   └── utils/           # Formatting & status helpers
│   └── .env.example
├── .env.example
└── package.json
```

---

## Getting Started

### 1. Prerequisites
- **Node.js** v18+ (tested with Node v26)
- **PostgreSQL** 14+ (local installation or hosted instance)

### 2. Install Dependencies

From the project root:

```bash
npm run install:all
```

Or separately:

```bash
cd server && npm install
cd ../client && npm install
```

### 3. Configure Environment Variables

Copy the example env files and update values for your environment:

```bash
cp server/.env.example server/.env
cp client/.env.example client/.env
```

See `.env.example` for every variable used:

| Variable | Description | Default |
|---|---|---|
| `PORT` | Express API port | `5000` |
| `NODE_ENV` | Runtime mode | `development` |
| `DATABASE_URL` | PostgreSQL connection URI | `postgresql://postgres:postgres@localhost:5432/sweety` |
| `JWT_SECRET` | Secret key used to sign JWT tokens | *(required, set a strong random string)* |
| `JWT_EXPIRES_IN` | Token expiration duration | `7d` |
| `CLIENT_URL` | Allowed CORS origin for the React app | `http://localhost:5173` |
| `VITE_API_URL` | API base URL used by Vite client | `/api` |

### 4. Set Up PostgreSQL Database

Create the database:

```sql
CREATE DATABASE sweety;
```

Run the schema migration:

```bash
npm run db:migrate
```

Seed the database with a demo user and sample readings (covers the entire previous month and current month-to-date, leaving today's 4th slot open so you can try adding one):

```bash
npm run db:seed
```

**Demo Account Credentials:**
- **Email**: `demo@sweety.app`
- **Password**: `Sweety@123`

### 5. Run the Server and Client

Open two terminals from the project root:

```bash
# Terminal 1 — API server (http://localhost:5000)
npm run dev:server

# Terminal 2 — React client (http://localhost:5173)
npm run dev:client
```

The Vite dev server proxies `/api/*` requests directly to `http://localhost:5000`.

### 6. Run Tests

The backend test suite runs unit tests for validators/date ranges and full HTTP integration tests against the Express app using an in-memory PostgreSQL engine (`pg-mem`), so tests run fast without needing an external database:

```bash
npm test
```

To build the React frontend for production:

```bash
npm run build:client
```

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/health` | No | Service health check |
| `GET` | `/api/slots` | No | Ordered list of the 4 daily time slots |
| `POST` | `/api/auth/register` | No | Register a new user (`name`, `email`, `password`) |
| `POST` | `/api/auth/login` | No | Authenticate and receive a JWT token |
| `GET` | `/api/auth/me` | Yes | Fetch the currently authenticated user |
| `GET` | `/api/readings?page=1&limit=20&date=YYYY-MM-DD` | Yes | Paginated list of the user's readings (optional date filter) |
| `GET` | `/api/readings/:id` | Yes | Get a single reading owned by the user |
| `POST` | `/api/readings` | Yes | Create a reading (`date`, `slot`, `value`) |
| `PUT` | `/api/readings/:id` | Yes | Update a reading owned by the user |
| `DELETE` | `/api/readings/:id` | Yes | Delete a reading owned by the user |
| `GET` | `/api/reports?date=YYYY-MM-DD` | Yes | Daily, Month-to-date, and Previous Month summaries + chart data |

---

## Notes

### Assumptions
- **Slot storage**: Meal slots are stored in PostgreSQL as canonical keys (`morning_fasting`, `after_breakfast`, `after_lunch`, `after_dinner`) with a `CHECK` constraint and mapped to display labels (`Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`). A `UNIQUE (user_id, reading_date, slot)` constraint enforces one reading per slot per day at the database level as well.
- **Validation precedence**: When a date already has all 4 readings, submitting another reading returns `"You can add only 4 readings per day."`; when a date has 1–3 readings and a duplicate slot is submitted, it returns `"You already have <a/an> <Slot> reading for this date."`.
- **Dates & timezones**: Readings are stored as PostgreSQL `DATE` columns (`YYYY-MM-DD`) and parsed as raw strings (OID `1082`) to prevent UTC-to-local off-by-one shifts. Future-date validation compares against the server's local calendar date.
- **Password hashing**: `bcryptjs` is used instead of native `bcrypt` to ensure reliable installation across Windows and newer Node.js versions with zero native build toolchain dependencies; it produces standard bcrypt hashes (`$2a$`).
- **Status badges**: Range badges (`Low`, `In range`, `Elevated`, `High`) and chart guide lines (`70` / `180 mg/dl`) are visual indicators only and are not medical advice.

### What I Would Improve With More Time
- Store JWTs in `HttpOnly`, `Secure` cookies with refresh tokens instead of `localStorage`.
- Add rate limiting (`express-rate-limit`), security headers (`helmet`), and request logging (`pino` / `morgan`).
- Accept the user's IANA timezone from the client (or user profile) for future-date checks across regions.
- Add React Testing Library component tests for the reading form modal and reports views, plus CSV/PDF export for sharing with a doctor.
- Add Docker Compose setup, Redis caching for report summaries, and optional reminder notifications.
