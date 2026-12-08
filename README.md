# Support Ticket Management System

A web app where users raise support tickets and an administrator manages them.
Built as a full-stack practical assignment: a React front end, an Express REST API and a PostgreSQL database.

**Live demo: [support-desk-91cv.onrender.com](https://support-desk-91cv.onrender.com)** (sign in with a [demo account](#demo-accounts)). It runs on a free plan, so the first visit after a quiet spell can take up to a minute.

![Admin dashboard](screenshots/admin-dashboard.png)

## Features

**Users**

- Register, sign in and sign out (new accounts are always regular users)
- Create a ticket with title, description and priority (Low, Medium, High)
- See only their own tickets, with counts per status
- Edit or delete their own tickets while they are still Open (with a confirmation step before deleting)
- Filter by status or priority, search by title or description, page through results

**Administrator**

- Seeded admin account that lands on its own dashboard at `/admin`
- Every user's tickets, with counts for Total, Open, In progress and Resolved
- Change a ticket's status (Open, In progress, Resolved) straight from the list or from the ticket page
- Same filters, search and pagination as users

**Everywhere**

- Validation in the browser and on the server, with errors shown under the field
- Loading, empty and error states; short success and failure messages after every action
- Filters and page number live in the URL, so refresh, the Back button and shared links keep them
- If the session expires, the next action returns to sign in and then back to the same page
- Show/hide button on password fields
- Responsive: desktop sidebar; on phones a top bar with a slide-in menu and sign out
- Keyboard friendly: visible focus, dialogs close with Escape and keep focus inside, reduced motion respected

## Screenshots

| Sign in                             | My tickets                                |
| ----------------------------------- | ----------------------------------------- |
| ![Sign in](screenshots/sign-in.png) | ![My tickets](screenshots/my-tickets.png) |

| Ticket details (owner)                           | Admin dashboard                                     |
| ------------------------------------------------ | --------------------------------------------------- |
| ![Ticket details](screenshots/ticket-detail.png) | ![Admin dashboard](screenshots/admin-dashboard.png) |

| Phone                                                                     | Phone menu                                                             |
| ------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| <img src="screenshots/mobile-tickets.png" width="300" alt="Phone view" /> | <img src="screenshots/mobile-menu.png" width="300" alt="Phone menu" /> |

## Diagrams

### Use case

![Use case diagram](diagrams/1-use-case.png)

### App flow

![App flow: screens and navigation](diagrams/7-app-flow.png)

### System architecture

![System architecture](diagrams/5-system-architecture.png)

### DFD level 1

![DFD level 1](<screenshots/DFD level1.jpeg>)

## Tech stack

| Layer      | Choice                                 | Why                                                               |
| ---------- | -------------------------------------- | ----------------------------------------------------------------- |
| Front end  | React 19 + Vite                        | Component-based UI with fast local development                    |
| Routing    | React Router 7                         | Real URLs, route guards, filters kept in the query string         |
| Back end   | Node.js + Express 5                    | Small, well-known REST framework; async errors reach one handler  |
| Database   | PostgreSQL with `pg` and plain SQL     | Real constraints in the schema, no ORM hiding the queries         |
| Auth       | `express-session` cookies + `bcryptjs` | Sign out really ends the session; no tokens stored in the browser |
| Validation | zod                                    | One schema per request, readable field errors                     |
| Security   | helmet, express-rate-limit, CORS       | Safe headers, brute-force protection on sign in and register      |
| Styling    | Plain CSS with design tokens           | No extra build setup                                              |

## Project structure

```text
TMS/
  client/                      React app (Vite)
    src/
      main.jsx                 BrowserRouter, ToastProvider, AuthProvider
      App.jsx                  Route table
      api.js                   fetch helper: cookies, error shape, expired-session hook
      constants.js             Status and priority labels
      context/                 AuthContext (signed-in user), toast messages
      hooks/                   useApi (loading data), useTicketFilters (filters in the URL)
      components/              AppShell, route guards, ticket table, filters, pagination,
                               count boxes, form fields, modal, confirm dialog
      pages/                   AuthPage, TicketList, TicketDetail, AdminDashboard, NotFound
      App.css, index.css       Styles
  server/                      Express API
    src/
      index.js                 Routes, middleware, validation, error handler
      db.js                    PostgreSQL connection pool
      schema.sql               Tables and constraints
      migrate.js               Applies schema.sql
      seed.js                  Demo admin, users and tickets
    .env.example               Settings template (no real secrets)
  screenshots/                 Images used in this README
```

### Pages

| URL            | Who            | Page                                                         |
| -------------- | -------------- | ------------------------------------------------------------ |
| `/login`       | Signed out     | Sign in                                                      |
| `/register`    | Signed out     | Create an account                                            |
| `/tickets`     | Users          | My tickets: counts, filters, list, New ticket                |
| `/tickets/:id` | Owner or admin | Ticket details: owner edits or deletes, admin changes status |
| `/admin`       | Admin          | All tickets: counts, filters, list with status dropdowns     |
| anything else  | Everyone       | Page not found                                               |

Route guards send signed-out visitors to `/login` (and back to the page they wanted afterwards), and send each role to its own page. The guards only control navigation; the server checks permissions on every request.

## Getting started

### Prerequisites

- Node.js **20.6 or newer** (the scripts use `node --env-file`)
- PostgreSQL 14 or newer
- Git

### 1. Clone and install

```bash
git clone https://github.com/Ujwal164/Support-Ticket-Management-System.git
cd Support-Ticket-Management-System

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
| `NODE_ENV`       | `development` locally; `production` turns on secure cookies and trusts the hosting proxy                                       |
| `SEED_PASSWORD`  | Password for all demo accounts                                                                                                 |

The client needs no settings locally. To point it at another API, set `VITE_API_URL` in `client/.env`.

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

## Deployment

The live demo runs as **one Render web service** with a **Neon** PostgreSQL database (both have free plans). In production Express also serves the built React app, so the site and the API share one address: the session cookie stays first-party and no CORS setup is needed.

`render.yaml` describes the service:

| Step  | Command                                                                            |
| ----- | ---------------------------------------------------------------------------------- |
| Build | build the client, install server packages, `npm run db:setup` (tables + demo data) |
| Start | `npm run start:prod` in `server/`                                                  |

To deploy your own copy:

1. Create a free database on [neon.tech](https://neon.tech) and copy its connection string.
2. On [render.com](https://render.com) choose **New → Blueprint** and select this repository.
3. Fill in `DATABASE_URL` (the Neon string) and `SEED_PASSWORD`. `SESSION_SECRET` is generated by Render.
4. Deploy. The app is served at `https://<service-name>.onrender.com`.

## Demo accounts

All demo accounts use the password from `SEED_PASSWORD` (default `Support123!`).

| Email               | Role  | Seeded tickets       |
| ------------------- | ----- | -------------------- |
| `admin@example.com` | Admin | 0 (sees all tickets) |
| `user1@example.com` | User  | 5                    |
| `user2@example.com` | User  | 5                    |

Signing in as `user2` and opening one of `user1`'s ticket URLs shows "Ticket not found", which demonstrates the access rules.

## Permissions

| Action                            | User (own tickets) | Admin          |
| --------------------------------- | ------------------ | -------------- |
| View tickets                      | Own only           | All            |
| Create a ticket                   | Yes                | No page for it |
| Edit title, description, priority | Only while Open    | No             |
| Delete a ticket                   | Only while Open    | No             |
| Change status                     | No                 | Yes            |

Every rule is enforced by the API, not only hidden in the UI. Ownership and "still Open" are checked inside the same `UPDATE`/`DELETE` statement, so a status change at the same moment cannot slip past the check.

## Database design

Two main tables, with rules enforced by the database as well as the API, plus a `session` table for sign-ins.

**users**: `id`, `name`, `email`, `password_hash`, `role` (`user` or `admin`), `created_at`

- Email is unique regardless of case (unique index on `lower(email)`)
- Only bcrypt hashes are stored, never plain passwords

**tickets**: `id`, `title`, `description`, `priority`, `status`, `created_by`, `created_at`, `updated_at`

- `priority` is limited to `low`, `medium`, `high`
- `status` is limited to `open`, `in_progress`, `resolved` and defaults to `open`
- `created_by` references `users(id)`, so every ticket has a real owner
- Title and description lengths are checked by `CHECK` constraints

**session**: `sid`, `sess`, `expire`, managed by `connect-pg-simple`. Sign-ins survive an API restart or redeploy.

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

| Method | Path             | Access         | Description                                                                                  |
| ------ | ---------------- | -------------- | -------------------------------------------------------------------------------------------- |
| POST   | `/auth/register` | Anyone         | Create an account (role is always `user`) and sign in                                        |
| POST   | `/auth/login`    | Anyone         | Sign in                                                                                      |
| POST   | `/auth/logout`   | Signed in      | End the session                                                                              |
| GET    | `/me`            | Signed in      | Current user                                                                                 |
| GET    | `/tickets`       | Signed in      | Own tickets (all for admin). Query: `status`, `priority`, `search`, `page`, `limit` (max 50) |
| GET    | `/tickets/stats` | Signed in      | Counts per status: `{ open, in_progress, resolved, total }`, same visibility as the list     |
| POST   | `/tickets`       | Signed in      | Create a ticket                                                                              |
| GET    | `/tickets/:id`   | Owner or admin | Ticket details                                                                               |
| PATCH  | `/tickets/:id`   | Owner or admin | Owner: title, description, priority while Open (409 otherwise). Admin: `status` only         |
| DELETE | `/tickets/:id`   | Owner          | Delete while Open (409 otherwise); admins get 403                                            |

Status codes: `400` invalid input or ID, `401` not signed in, `403` action not allowed for the role, `404` missing or someone else's ticket, `409` ticket no longer Open or email already registered, `413` body over 16 KB, `429` too many sign-in attempts.

## Security

- Passwords hashed with bcrypt (cost 12); the 72-byte limit is checked in bytes, because bcrypt ignores anything after 72 bytes
- All SQL uses parameterised queries, which prevents SQL injection
- The ticket owner comes from the session, never from the request body
- Another user's ticket returns **404**, so ticket IDs reveal nothing
- Registration ignores any `role` sent by the client
- A new session ID is issued at sign in and registration (prevents session fixation)
- Sessions are stored in PostgreSQL, not server memory; sign out deletes the stored session
- In search, `%` and `_` are matched literally, not as SQL wildcards
- Session cookie is `httpOnly`, `SameSite=Lax`, and `Secure` in production
- Sign in and register are rate limited (20 attempts per 15 minutes)
- Request bodies are limited to 16 KB; malformed JSON and invalid IDs return 400, not 500
- Secrets live in `.env`, which is not committed

## Testing

Tested by hand and with scripted browser runs (headless Chrome) covering sign in and register, route guards, session expiry, filters in the URL, pagination, the admin dashboard, create, edit and delete with their messages, and layouts at 320, 360, 768 and 1024 px wide. The API was tested separately for edge cases such as other users' tickets, invalid IDs, malformed JSON, oversized bodies and role changes.

These scripts are not part of the repository yet; there is no `npm test`.

## Known limitations

- The free hosting plan sleeps after 15 minutes without visits; the first request after that takes up to a minute.
- The demo accounts share a published password, so anyone can sign in to the live demo as admin.
- No automated test suite in the repository.
- No password reset, email notifications, comments, attachments or audit history.

## AI assistance

AI tools (Claude by Anthropic and ChatGPT) were used during development for planning, code review, debugging help and documentation drafts. All code was reviewed, run and tested by me, and I can explain and modify any part of it.
