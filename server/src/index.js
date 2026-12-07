import crypto from 'node:crypto'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import session from 'express-session'
import connectPgSimple from 'connect-pg-simple'
import helmet from 'helmet'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import { z } from 'zod'
import { pool } from './db.js'

const app = express()
const port = Number(process.env.PORT || 3001)

// Behind a hosting proxy (e.g. Render) the real client IP is in X-Forwarded-For.
// Only trust that header in production; locally any client could fake it to dodge the rate limit.
if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1)
app.use(helmet())
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173', credentials: true }))
app.use(express.json({ limit: '16kb' }))
// Sessions live in the "session" table (see schema.sql), not in server memory,
// so restarting or redeploying the API keeps everyone signed in.
const PgSession = connectPgSimple(session)
app.use(session({
  store: new PgSession({ pool, tableName: 'session' }),
  name: 'ticket.sid',
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production' },
}))

const STATUSES = ['open', 'in_progress', 'resolved']

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  // Same JSON shape as every other error, so the client can show the message.
  message: { error: { message: 'Too many attempts. Please try again in 15 minutes.' } },
})
// bcrypt only uses the first 72 bytes of a password. Characters outside English take
// 2-4 bytes each, so the limit is checked in bytes; otherwise two different long
// passwords could hash the same.
const MAX_PASSWORD_BYTES = 72
const passwordSchema = z.string().min(8).refine((value) => Buffer.byteLength(value, 'utf8') <= MAX_PASSWORD_BYTES, {
  message: 'Password is too long (72 bytes at most; some characters count as 2 to 4)',
})
const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email().max(254).transform((value) => value.toLowerCase()),
  password: passwordSchema,
})
const loginSchema = z.object({
  email: z.email().transform((value) => value.toLowerCase()),
  password: z.string().min(1).refine((value) => Buffer.byteLength(value, 'utf8') <= MAX_PASSWORD_BYTES),
})
const ticketSchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10).max(5000),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
})
const ticketUpdateSchema = z.object({
  title: z.string().trim().min(3).max(150).optional(),
  description: z.string().trim().min(10).max(5000).optional(),
  priority: z.enum(['low', 'medium', 'high']).optional(),
  status: z.enum(STATUSES).optional(),
}).refine((value) => Object.keys(value).length > 0, { message: 'Change at least one field' })

function requireAuth(req, res, next) {
  if (!req.session.userId) return res.status(401).json({ error: { message: 'Please sign in' } })
  next()
}
// Ticket IDs are Postgres INTEGERs: only plain digits from 1 to 2147483647 are valid.
// Anything else ("abc", "1.5", "1e3", "-1", "99999999999") returns null instead of reaching the database.
const MAX_INT = 2147483647
function parseTicketId(value) {
  if (!/^\d+$/.test(value)) return null
  const id = Number(value)
  return id >= 1 && id <= MAX_INT ? id : null
}

function publicUser(row) {
  return { id: row.id, name: row.name, email: row.email, role: row.role }
}

// Throw away the current session and start a new one with a fresh ID, then record who signed in.
// This stops session fixation: a session ID someone got hold of before sign-in is useless afterwards.
function startSession(req, user) {
  return new Promise((resolve, reject) => {
    req.session.regenerate((error) => {
      if (error) return reject(error)
      req.session.userId = user.id
      req.session.role = user.role
      resolve()
    })
  })
}
function ticketResult(row) {
  return { ...row, created_at: row.created_at, updated_at: row.updated_at }
}

app.post('/api/auth/register', authLimiter, async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body)
    const hash = await bcrypt.hash(data.password, 12)
    const result = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'user') RETURNING id, name, email, role`,
      [data.name, data.email, hash],
    )
    await startSession(req, result.rows[0])
    res.status(201).json({ user: publicUser(result.rows[0]) })
  } catch (error) { next(error) }
})

app.post('/api/auth/login', authLimiter, async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body)
    const result = await pool.query('SELECT * FROM users WHERE lower(email) = $1', [data.email])
    const user = result.rows[0]
    if (!user || !(await bcrypt.compare(data.password, user.password_hash))) {
      return res.status(401).json({ error: { message: 'Wrong email or password' } })
    }
    await startSession(req, user)
    res.json({ user: publicUser(user) })
  } catch (error) { next(error) }
})

app.post('/api/auth/logout', requireAuth, (req, res) => {
  req.session.destroy(() => res.status(204).end())
})

app.get('/api/me', requireAuth, async (req, res, next) => {
  try {
    const result = await pool.query('SELECT id, name, email, role FROM users WHERE id = $1', [req.session.userId])
    if (!result.rows[0]) return res.status(404).json({ error: { message: 'User not found' } })
    res.json({ user: publicUser(result.rows[0]) })
  } catch (error) { next(error) }
})

app.get('/api/tickets', requireAuth, async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status : ''
    const priority = typeof req.query.priority === 'string' ? req.query.priority : ''
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : ''
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1)
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10))
    const values = []
    const where = req.session.role === 'admin' ? [] : [`t.created_by = $${values.push(req.session.userId)}`]
    if (STATUSES.includes(status)) where.push(`t.status = $${values.push(status)}`)
    if (['low', 'medium', 'high'].includes(priority)) where.push(`t.priority = $${values.push(priority)}`)
    if (search) {
      // Escape LIKE's wildcards so "50%" or "user_1" are searched for literally.
      const pattern = `%${search.replace(/[\\%_]/g, '\\$&')}%`
      where.push(`(t.title ILIKE $${values.push(pattern)} ESCAPE '\\' OR t.description ILIKE $${values.length} ESCAPE '\\')`)
    }
    const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : ''
    const offset = (page - 1) * limit
    const count = await pool.query(`SELECT count(*)::int AS total FROM tickets t ${whereSql}`, values)
    const data = await pool.query(
      `SELECT t.*, u.name AS creator_name
       FROM tickets t JOIN users u ON u.id = t.created_by
       ${whereSql} ORDER BY t.created_at DESC LIMIT $${values.length + 1} OFFSET $${values.length + 2}`,
      [...values, limit, offset],
    )
    res.json({ tickets: data.rows.map(ticketResult), pagination: { page, limit, total: count.rows[0].total } })
  } catch (error) { next(error) }
})

app.post('/api/tickets', requireAuth, async (req, res, next) => {
  try {
    const data = ticketSchema.parse(req.body)
    const result = await pool.query(
      `INSERT INTO tickets (title, description, priority, created_by)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [data.title, data.description, data.priority, req.session.userId],
    )
    res.status(201).json({ ticket: ticketResult(result.rows[0]) })
  } catch (error) { next(error) }
})

// Counts per status for the dashboard cards, with the same visibility rule as the list:
// an admin counts every ticket, a user only their own. Declared before /:id so
// "stats" is not read as a ticket ID.
app.get('/api/tickets/stats', requireAuth, async (req, res, next) => {
  try {
    const isAdmin = req.session.role === 'admin'
    const result = await pool.query(
      `SELECT status, count(*)::int AS count FROM tickets
       ${isAdmin ? '' : 'WHERE created_by = $1'}
       GROUP BY status`,
      isAdmin ? [] : [req.session.userId],
    )
    // Statuses with no tickets are missing from GROUP BY, so start every count at 0.
    const stats = Object.fromEntries(STATUSES.map((status) => [status, 0]))
    for (const row of result.rows) stats[row.status] = row.count
    stats.total = result.rows.reduce((sum, row) => sum + row.count, 0)
    res.json({ stats })
  } catch (error) { next(error) }
})

app.get('/api/tickets/:id', requireAuth, async (req, res, next) => {
  try {
    const id = parseTicketId(req.params.id)
    if (!id) return res.status(400).json({ error: { message: 'Invalid ticket ID' } })
    const result = await pool.query(
      `SELECT t.*, u.name AS creator_name FROM tickets t
       JOIN users u ON u.id = t.created_by WHERE t.id = $1`,
      [id],
    )
    const ticket = result.rows[0]
    if (!ticket) return res.status(404).json({ error: { message: 'Ticket not found' } })
    if (req.session.role !== 'admin' && ticket.created_by !== req.session.userId) {
      return res.status(404).json({ error: { message: 'Ticket not found' } })
    }
    res.json({ ticket: ticketResult(ticket) })
  } catch (error) { next(error) }
})

app.patch('/api/tickets/:id', requireAuth, async (req, res, next) => {
  try {
    const id = parseTicketId(req.params.id)
    if (!id) return res.status(400).json({ error: { message: 'Invalid ticket ID' } })
    const data = ticketUpdateSchema.parse(req.body)
    const contentKeys = ['title', 'description', 'priority'].filter((key) => data[key] !== undefined)

    // Admin: may change the status only, on any ticket.
    if (req.session.role === 'admin') {
      if (contentKeys.length > 0) return res.status(403).json({ error: { message: 'Admins can only change the status' } })
      const updated = await pool.query(
        'UPDATE tickets SET status = $1, updated_at = now() WHERE id = $2 RETURNING *',
        [data.status, id],
      )
      if (!updated.rows[0]) return res.status(404).json({ error: { message: 'Ticket not found' } })
      return res.json({ ticket: ticketResult(updated.rows[0]) })
    }

    // Owner: may change title, description and priority, only while the ticket is open.
    if (data.status !== undefined) return res.status(403).json({ error: { message: 'Only admins can change status' } })

    // Build "title = $1, priority = $2" from the fields that were sent. Column names come
    // from the fixed contentKeys list, never from the request, so this stays injection-safe.
    const values = contentKeys.map((key) => data[key])
    const setSql = contentKeys.map((key, i) => `${key} = $${i + 1}`).join(', ')
    values.push(id, req.session.userId)

    // Owner and "still open" are checked inside the UPDATE itself, so an admin changing
    // the status at the same moment cannot slip past the check.
    const updated = await pool.query(
      `UPDATE tickets SET ${setSql}, updated_at = now()
       WHERE id = $${values.length - 1} AND created_by = $${values.length} AND status = 'open'
       RETURNING *`,
      values,
    )
    if (updated.rows[0]) return res.json({ ticket: ticketResult(updated.rows[0]) })

    // Nothing was updated: find out why. Another user's ticket looks the same as a missing one (404).
    const own = await pool.query('SELECT status FROM tickets WHERE id = $1 AND created_by = $2', [id, req.session.userId])
    if (!own.rows[0]) return res.status(404).json({ error: { message: 'Ticket not found' } })
    res.status(409).json({ error: { message: 'Only open tickets can be edited' } })
  } catch (error) { next(error) }
})

app.delete('/api/tickets/:id', requireAuth, async (req, res, next) => {
  try {
    const id = parseTicketId(req.params.id)
    if (!id) return res.status(400).json({ error: { message: 'Invalid ticket ID' } })
    // Admins see every ticket, so a 404 would be misleading: they are simply not allowed to delete.
    if (req.session.role === 'admin') return res.status(403).json({ error: { message: 'Admins can change the status but cannot delete tickets' } })

    // Owner, id and "still open" are checked inside the DELETE itself,
    // so an admin changing the status at the same moment cannot slip past the check.
    const result = await pool.query(
      `DELETE FROM tickets WHERE id = $1 AND created_by = $2 AND status = 'open'`,
      [id, req.session.userId],
    )
    if (result.rowCount === 1) return res.status(204).end()

    // Nothing was deleted: find out why. Another user's ticket looks the same as a missing one (404).
    const own = await pool.query('SELECT status FROM tickets WHERE id = $1 AND created_by = $2', [id, req.session.userId])
    if (!own.rows[0]) return res.status(404).json({ error: { message: 'Ticket not found' } })
    res.status(409).json({ error: { message: 'Only open tickets can be deleted' } })
  } catch (error) { next(error) }
})

// Any /api path that no route above matched: JSON 404 instead of Express's HTML page.
app.use('/api', (req, res) => {
  res.status(404).json({ error: { message: 'Not found' } })
})

// In production the API also serves the built React app (client/dist), so the site and
// the API share one address and the session cookie stays first-party.
if (process.env.NODE_ENV === 'production') {
  const clientDist = fileURLToPath(new URL('../../client/dist', import.meta.url))
  app.use(express.static(clientDist))
  // Any other GET is a page such as /tickets/5: send index.html and let React Router show it.
  app.get('/{*page}', (req, res) => res.sendFile(path.join(clientDist, 'index.html')))
}

app.use((error, req, res, _next) => {
  if (error?.code === '23505') return res.status(409).json({ error: { message: 'Email already exists', fields: { email: 'This email is already registered' } } })
  if (error instanceof z.ZodError) {
    const fields = Object.fromEntries(error.issues.map((issue) => [issue.path.join('.') || 'form', issue.message]))
    return res.status(400).json({ error: { message: 'Please check the highlighted fields', fields } })
  }
  // Errors from express.json() while reading the body: the client sent something wrong, not a server fault.
  if (error?.type === 'entity.parse.failed') return res.status(400).json({ error: { message: 'Request body is not valid JSON' } })
  if (error?.type === 'entity.too.large') return res.status(413).json({ error: { message: 'Request body is too large' } })
  console.error(error)
  res.status(500).json({ error: { message: 'Unexpected server error' } })
})

app.listen(port, () => console.log(`Support ticket API listening on http://localhost:${port}`))
