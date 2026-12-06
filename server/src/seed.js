import bcrypt from 'bcryptjs'
import { pool } from './db.js'

const password = process.env.SEED_PASSWORD || 'Support123!'

async function seed() {
  const adminHash = await bcrypt.hash(password, 12)
  const admin = await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ('Seed Admin', 'admin@example.com', $1, 'admin')
     ON CONFLICT (email) DO UPDATE SET role = 'admin', password_hash = EXCLUDED.password_hash
     RETURNING id`,
    [adminHash],
  )

  for (let i = 1; i <= 2; i += 1) {
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'user')
       ON CONFLICT (email) DO NOTHING`,
      [`Demo User ${i}`, `user${i}@example.com`, adminHash],
    )
  }

  const user = await pool.query(`SELECT id FROM users WHERE email = 'user1@example.com'`)
  const priorities = ['low', 'medium', 'high']
  const statuses = ['open', 'pending', 'resolved', 'closed']

  for (let i = 1; i <= 10; i += 1) {
    await pool.query(
      `INSERT INTO tickets (title, description, priority, status, created_by)
       SELECT $1, $2, $3, $4, $5
       WHERE NOT EXISTS (SELECT 1 FROM tickets WHERE title = $1)`,
      [
        `Demo support request ${i}`,
        `This is demo ticket ${i}. It includes enough detail to reproduce the reported issue.`,
        priorities[i % priorities.length],
        statuses[i % statuses.length],
        i % 2 === 0 ? user.rows[0].id : admin.rows[0].id,
      ],
    )
  }
  console.log('Seed complete')
}

seed().finally(() => pool.end())
