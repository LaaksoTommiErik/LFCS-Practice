import argon2 from 'argon2'
import { Pool } from 'pg'

let pool

function getPool() {
  if (pool) return pool

  const connectionString = process.env.DATABASE_URL
  if (!connectionString) {
    throw new Error('DATABASE_URL is required for database access')
  }

  pool = new Pool({ connectionString })
  return pool
}

function parsePositiveInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10)

  if (!Number.isFinite(parsed) || parsed < 1) {
    return fallback
  }

  return parsed
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function getDbInitRetryConfig() {
  return {
    maxAttempts: parsePositiveInteger(process.env.DB_INIT_RETRIES, 10),
    delayMs: parsePositiveInteger(process.env.DB_INIT_RETRY_DELAY_MS, 2000),
  }
}

async function createSchema() {
  const db = getPool()

  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'user',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS user_sessions (
      sid TEXT PRIMARY KEY,
      sess JSONB NOT NULL,
      expire TIMESTAMPTZ NOT NULL
    );
  `)

  await db.query(`
    CREATE TABLE IF NOT EXISTS progress (
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      task_id TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'not started',
      evidence TEXT NOT NULL DEFAULT '',
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (user_id, task_id)
    );
  `)
}

export async function initDb() {
  const { maxAttempts, delayMs } = getDbInitRetryConfig()
  let lastError

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      await createSchema()

      if (attempt > 1) {
        console.log(JSON.stringify({
          ts: new Date().toISOString(),
          level: 'info',
          event: 'database_init_succeeded_after_retry',
          attempt,
          max_attempts: maxAttempts,
        }))
      }

      return
    } catch (error) {
      lastError = error

      console.warn(JSON.stringify({
        ts: new Date().toISOString(),
        level: 'warn',
        event: 'database_init_failed',
        attempt,
        max_attempts: maxAttempts,
        retry_delay_ms: attempt < maxAttempts ? delayMs : 0,
        error_code: error.code || null,
        error_message: error.message,
      }))

      if (attempt < maxAttempts) {
        await sleep(delayMs)
      }
    }
  }

  throw new Error(`Database initialization failed after ${maxAttempts} attempts: ${lastError?.message || 'unknown error'}`)
}

export async function hashPassword(password) {
  return argon2.hash(password, { type: argon2.argon2id })
}

export async function verifyPassword(password, hash) {
  return argon2.verify(hash, password)
}

export async function getUserByEmail(email) {
  const result = await getPool().query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()])
  return result.rows[0]
}

export async function getUserById(id) {
  const result = await getPool().query('SELECT id, email, role FROM users WHERE id = $1', [id])
  return result.rows[0]
}

export async function createUser(email, passwordHash, role = 'user') {
  return getPool().query('INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3)', [email.toLowerCase(), passwordHash, role])
}

export async function loadProgress(userId) {
  const result = await getPool().query('SELECT task_id, status, evidence FROM progress WHERE user_id = $1', [userId])
  return result.rows.reduce((acc, r) => {
    acc[r.task_id] = { status: r.status, evidence: r.evidence }
    return acc
  }, {})
}

export async function upsertProgress(userId, { taskId, status, evidence }) {
  await getPool().query(`
    INSERT INTO progress (user_id, task_id, status, evidence, updated_at)
    VALUES ($1, $2, $3, $4, NOW())
    ON CONFLICT(user_id, task_id)
    DO UPDATE SET status=excluded.status, evidence=excluded.evidence, updated_at=NOW()
  `, [userId, taskId, status, evidence || ''])
}

export async function checkDatabase() {
  return getPool().query('SELECT 1 AS ok')
}

export { getPool }
