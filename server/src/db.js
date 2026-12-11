import pg from 'pg'

const { Pool } = pg

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.PGSSL === 'require' ? { rejectUnauthorized: false } : undefined,
})

// An idle connection can drop when no request is running (e.g. the database restarts).
// Without this listener that error would crash the server; the pool opens a new connection when needed.
pool.on('error', (error) => console.error('Idle database connection failed:', error))
