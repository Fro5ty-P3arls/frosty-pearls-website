import { query } from '../config/db.js';

let schemaEnsured = false;
let schemaPromise = null;

/**
 * Idempotently creates the transactional outbox & publish-state tables.
 * Non-destructive: safe to run on every server boot or first outbox write.
 */
export async function ensureOutboxSchema(client = null) {
  if (schemaEnsured) return;
  if (!schemaPromise) {
    const runner = client ? (sql) => client.query(sql) : (sql) => query(sql);
    schemaPromise = (async () => {
      await runner(`
        CREATE TABLE IF NOT EXISTS snapshot_outbox (
          id BIGSERIAL PRIMARY KEY,
          event_type TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'pending',
          attempts INT NOT NULL DEFAULT 0,
          max_attempts INT NOT NULL DEFAULT 5,
          next_attempt_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          locked_by TEXT,
          locked_at TIMESTAMPTZ,
          last_error TEXT,
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          processed_at TIMESTAMPTZ
        );
      `);

      await runner(`
        CREATE INDEX IF NOT EXISTS idx_snapshot_outbox_pending
        ON snapshot_outbox (status, next_attempt_at, id);
      `);

      await runner(`
        CREATE TABLE IF NOT EXISTS snapshot_publish_state (
          id SMALLINT PRIMARY KEY DEFAULT 1,
          status TEXT NOT NULL DEFAULT 'idle',
          last_published_at TIMESTAMPTZ,
          last_attempt_at TIMESTAMPTZ,
          last_url TEXT,
          last_checksum TEXT,
          last_error TEXT,
          last_event_id BIGINT NOT NULL DEFAULT 0,
          bytes INT NOT NULL DEFAULT 0,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
        );
      `);

      await runner(`
        INSERT INTO snapshot_publish_state (id, status)
        VALUES (1, 'idle')
        ON CONFLICT (id) DO NOTHING;
      `);

      schemaEnsured = true;
    })().catch((err) => {
      schemaPromise = null;
      throw err;
    });
  }

  return schemaPromise;
}

/**
 * Records a durable snapshot-publishing event inside the caller's PostgreSQL transaction.
 * If the caller rolls back, this outbox row is rolled back atomically too.
 */
export async function enqueueSnapshotOutboxEvent(client, eventType) {
  if (!client || typeof client.query !== 'function') {
    throw new Error('enqueueSnapshotOutboxEvent requires an active transaction client.');
  }

  await ensureOutboxSchema(client);

  const { rows } = await client.query(
    `INSERT INTO snapshot_outbox (event_type, status, next_attempt_at)
     VALUES ($1, 'pending', NOW())
     RETURNING id, event_type, status, created_at;`,
    [String(eventType || 'unknown')]
  );

  return rows[0];
}
