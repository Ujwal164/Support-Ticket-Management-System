# Support Ticket Management System

A small web app where users raise support tickets and an administrator manages them.
Built as a full-stack practical assignment: a React front end, an Express REST API and a PostgreSQL database.

## Features

**Users**

- Register, log in and log out (new accounts are always regular users)
- Create a ticket with title, description and priority (Low, Medium, High)
- See only their own tickets, open a ticket to view its details
- Filter by status or priority and search by title or description

**Administrator**

- Seeded admin account
- See every user's tickets with the same filters and search
- Change a ticket's status: Open, In Progress, Resolved

**Everywhere**

- Server-side validation with clear field errors
- Loading, error and empty states, plus success and failure messages
- Layout that works on desktop and mobile

## Tech stack

| Layer      | Choice                                 | Why                                                              |
| ---------- | -------------------------------------- | ---------------------------------------------------------------- |
| Front end  | React 19 + Vite                        | Component-based UI with fast local development                   |
| Back end   | Node.js + Express 5                    | Small, well-known REST framework; async errors reach one handler |
| Database   | PostgreSQL with `pg` and plain SQL     | Real constraints in the schema, no ORM to hide the queries       |
| Auth       | `express-session` cookies + `bcryptjs` | Logout really ends the session; no tokens stored in the browser  |
| Validation | zod                                    | One schema per request, readable field errors                    |
| Security   | helmet, express-rate-limit, CORS       | Safe headers, brute-force protection on login and register       |
| Styling    | Plain CSS                              | No extra build setup                                             |

## Project structure

```text
TMS/
  client/                 React app (Vite)
    src/
      App.jsx             Screens, API helper and routing
      App.css, index.css  Styles
  server/                 Express API
    src/
      index.js            Routes, middleware, validation, error handler
      db.js               PostgreSQL connection pool
      schema.sql          Tables, constraints and indexes
      migrate.js          Applies schema.sql
      seed.js             Demo admin, users and tickets
    .env.example          Settings template (no real secrets)
```

## Getting started

### Prerequisites

- Node.js **20.6 or newer** (the scripts use `node --env-file`)
- PostgreSQL 14 or newer
- Git

### 1. Clone and install

```bash
git clone <repository-url>
cd TMS

cd server
npm install

cd ../client
npm install
```

### 2. Create the database

Create an empty database named `tickets`, with `psql` or pgAdmin:

```bash
psql -U postgres -c "CREATE DATABASE tickets;"
```

### 3. Configure the server

```bash
cd server
cp .env.example .env
```

Edit `server/.env`:

| Variable         | What to put                                                                                                                    |
| ---------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `DATABASE_URL`   | `postgres://USER:PASSWORD@localhost:5432/tickets`. Special characters in the password must be URL-encoded (`@` becomes `%40`). |
| `SESSION_SECRET` | A long random string. Generate one with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`             |
| `PGSSL`          | Leave empty locally; `require` for hosted databases such as Neon                                                               |
| `PORT`           | API port, default `3001`                                                                                                       |
| `CLIENT_ORIGIN`  | Front-end URL, default `http://localhost:5173`                                                                                 |
| `NODE_ENV`       | `development` locally; `production` turns on secure cookies                                                                    |
| `SEED_PASSWORD`  | Password for all demo accounts                                                                                                 |

### 4. Create the tables and demo data

```bash
cd server
npm run migrate
npm run seed
```

Both commands are safe to run more than once.

### 5. Run the app

In two terminals:

```bash
# Terminal 1
cd server
npm run dev       # API on http://localhost:3001

# Terminal 2
cd client
npm run dev       # App on http://localhost:5173
```

Open http://localhost:5173.

## Demo accounts

All demo accounts use the password from `SEED_PASSWORD` (default `Support123!`).

| Email               | Role  | Seeded tickets       |
| ------------------- | ----- | -------------------- |
| `admin@example.com` | Admin | 0 (sees all tickets) |
| `user1@example.com` | User  | 5                    |
| `user2@example.com` | User  | 5                    |

Logging in as `user2` and opening one of `user1`'s ticket IDs shows "Ticket not found", which demonstrates the access rules.

## Database design

Two tables, with rules enforced by the database as well as the API.

**users**: `id`, `name`, `email`, `password_hash`, `role` (`user` or `admin`), `created_at`

- Email is unique regardless of case (unique index on `lower(email)`)
- Only bcrypt hashes are stored, never plain passwords

**tickets**: `id`, `title`, `description`, `priority`, `status`, `created_by`, `created_at`, `updated_at`

- `priority` is limited to `low`, `medium`, `high`
- `status` is limited to `open`, `in_progress`, `resolved` and defaults to `open`
- `created_by` references `users(id)`, so every ticket has a real owner
- Title and description lengths are checked by `CHECK` constraints

## API

All routes are under `/api` and return JSON. Errors always use this shape:

```json
{
  "error": {
    "message": "Please check the highlighted fields",
    "fields": { "title": "..." }
  }
}
```

| Method | Path             | Access         | Description                                                                                 |
| ------ | ---------------- | -------------- | ------------------------------------------------------------------------------------------- |
| POST   | `/auth/register` | Anyone         | Create an account (role is always `user`)                                                   |
| POST   | `/auth/login`    | Anyone         | Start a session                                                                             |
| POST   | `/auth/logout`   | Signed in      | End the session                                                                             |
| GET    | `/me`            | Signed in      | Current user                                                                                |
| GET    | `/tickets`       | Signed in      | Own tickets (all tickets for admin). Query: `status`, `priority`, `search`, `page`, `limit` |
| POST   | `/tickets`       | Signed in      | Create a ticket                                                                             |
| GET    | `/tickets/:id`   | Owner or admin | Ticket details                                                                              |
| PATCH  | `/tickets/:id`   | Owner or admin | Edit fields; only admins may change `status`                                                |
| DELETE | `/tickets/:id`   | Admin          | Delete a ticket                                                                             |

## Security

- Passwords hashed with bcrypt (cost 12)
- All SQL uses parameterised queries, which prevents SQL injection
- The ticket owner comes from the session, never from the request body
- Another user's ticket returns **404**, so ticket IDs reveal nothing
- Registration ignores any `role` sent by the client
- Session cookie is `httpOnly`, `SameSite=Lax`, and `Secure` in production
- Login and register are rate limited (20 requests per 15 minutes)
- Secrets live in `.env`, which is not committed

## Current Known limitations and work in progress

- Users cannot yet edit or delete their own open tickets from the UI. The planned rule is that owners can edit or delete while a ticket is Open.
- Admins can currently delete tickets. The plan is to remove this so only owners delete.
- Admins and users share one dashboard; a separate admin page with status counts is planned.
- The server supports pagiemory, so restarting the API signs everyone out. Moving them to PostgreSQL is planned.
- No automated tests yet.
- No password reset, email notifications, comments, attachments or audit history.

## Screenshots

\_To be added in `docs/screenation, but the UI shows only the first page.

- Sessions are stored in mnshots/`: user ticket flow, admin dashboard, mobile view.\_

## AI assistance

AI tools (Claude by Anthropic and Chatgpt) were used during development for planning, code review, debugging help and documentation drafts. All code was reviewed, run and tested by me, and I can explain and modify any part of it.
