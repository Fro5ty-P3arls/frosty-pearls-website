import net from 'node:net';
import { Pool } from 'pg';
import { env } from './env.js';

// Prevent Node's default 250ms happy-eyeballs timeout from failing Neon cold starts.
if (typeof net.setDefaultAutoSelectFamilyAttemptTimeout === 'function') {
  net.setDefaultAutoSelectFamilyAttemptTimeout(2000);
}

function resolveDatabaseConnectionString(rawUrl) {
  const parsed = new URL(rawUrl);
  const sslMode = parsed.searchParams.get('sslmode')?.toLowerCase();

  // Normalize alias modes ('prefer', 'require', 'verify-ca') to 'verify-full'
  // so pg-connection-string enforces full TLS certificate verification without warnings.
  if (!sslMode || ['prefer', 'require', 'verify-ca'].includes(sslMode)) {
    parsed.searchParams.set('sslmode', 'verify-full');
  }

  return parsed.toString();
}

export const pool = new Pool({
  connectionString: resolveDatabaseConnectionString(env.databaseUrl),
  max: 10,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 15000,
});

pool.on('error', (err) => {
  console.error('[DB] Unexpected PostgreSQL pool error:', err.message);
});

export async function query(text, params) {
  return pool.query(text, params);
}

/**
 * Runs `fn(client)` inside a PostgreSQL transaction (`BEGIN` / `COMMIT` / `ROLLBACK`).
 */
export async function withTransaction(fn) {
  const client = await pool.connect();
  const onClientError = (err) => {
    console.error('[DB] Checked-out transaction client error:', err.code || err.message);
  };
  client.on('error', onClientError);
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.off('error', onClientError);
    client.release();
  }
}

export async function testDatabaseConnection() {
  const result = await query('SELECT NOW() AS current_time;');
  return result.rows[0];
}

let isPoolClosed = false;

export async function closePool() {
  if (isPoolClosed) return;
  isPoolClosed = true;
  await pool.end();
  console.log('[DB] PostgreSQL pool closed.');
}
