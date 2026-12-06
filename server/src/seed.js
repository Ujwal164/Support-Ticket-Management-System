import bcrypt from 'bcryptjs'
import { pool } from './db.js'

const password = process.env.SEED_PASSWORD || 'Support123!'

async function seed() {
  const passwordHash = await bcrypt.hash(password, 12)

  // 1. Admin account
  await pool.query(
    `INSERT INTO users (name, email, password_hash, role)
     VALUES ('Seed Admin', 'admin@example.com', $1, 'admin')
     ON CONFLICT ((lower(email))) DO UPDATE SET role = 'admin', password_hash = EXCLUDED.password_hash`,
    [passwordHash],
  )

  // 2. Two normal users
  for (let i = 1; i <= 2; i += 1) {
    await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, 'user')
       ON CONFLICT ((lower(email))) DO NOTHING`,
      [`Demo User ${i}`, `user${i}@example.com`, passwordHash],
    )
  }

  // 3. Get the ids of user1 and user2
  const users = await pool.query(
    `SELECT id FROM users WHERE email IN ('user1@example.com', 'user2@example.com') ORDER BY email`,
  )
  const user1 = users.rows[0]
  const user2 = users.rows[1]

  // 4. Ten tickets: even numbers go to user1, odd numbers go to user2
  const priorities = ['low', 'medium', 'high']
  const statuses = ['open', 'in_progress', 'resolved']

  for (let i = 1; i <= 10; i += 1) {
    await pool.query(
      `INSERT INTO tickets (title, description, priority, status, created_by)
       SELECT $1::varchar, $2, $3, $4, $5
       WHERE NOT EXISTS (SELECT 1 FROM tickets WHERE title = $1::varchar)`,
      [
        `Demo support request ${i}`,
        `This is demo ticket ${i}. It includes enough detail to reproduce the reported issue.`,
        priorities[i % priorities.length],
        statuses[i % statuses.length],
        i % 2 === 0 ? user1.id : user2.id,
      ],
    )
  }

  console.log('Seed complete')
}

seed().finally(() => pool.end())