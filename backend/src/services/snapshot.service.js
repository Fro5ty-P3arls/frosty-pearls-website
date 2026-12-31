import crypto from 'node:crypto';
import { pool, query } from '../config/db.js';
import cloudinary from '../config/cloudinary.js';
import { ensureOutboxSchema } from './outbox.service.js';

const SNAPSHOT_PUBLIC_ID = 'frosty-pearls/public-snapshot.json';
const ADVISORY_LOCK_KEY = 94827103; // Fixed 32-bit int key for snapshot publishing serialization
const LOCK_TIMEOUT_MS = 120_000; // Reclaim processing rows if worker crashed > 2m ago
const POLL_INTERVAL_MS = 15_000;
const RETRY_BACKOFF_MS = [5_000, 15_000, 45_000, 120_000, 300_000];
const WORKER_ID = `worker-${process.pid}-${crypto.randomBytes(3).toString('hex')}`;

let pollTimer = null;
let workerRunning = false;
let localKickScheduled = false;

export function computeBackoffMs(attempts) {
  const idx = Math.max(0, Math.min(attempts - 1, RETRY_BACKOFF_MS.length - 1));
  return RETRY_BACKOFF_MS[idx];
}

/**
 * Generates a consistent, strictly allowlisted public website snapshot
 * from Neon PostgreSQL. Never includes admin, auth, or private fields.
 */
export async function buildPublicSnapshot() {
  const [settingsRes, categoriesRes, productsRes, announcementsRes, galleryRes, reviewsRes] =
    await Promise.all([
      query(
        `SELECT show_prices, updated_at
         FROM site_settings
         WHERE id = 1
         LIMIT 1;`
      ),
      query(
        `SELECT
           id, name, slug, description, image_url,
           parent_category_id, sort_order, created_at, updated_at
         FROM categories
         WHERE is_active = true
         ORDER BY sort_order ASC, name ASC;`
      ),
      query(
        `SELECT
           p.id, p.category_id, c.name AS category_name, c.slug AS category_slug,
           p.name, p.slug, p.description, p.price, p.price_label, p.price_tag,
           p.image_url, p.tags, p.is_available, p.is_featured, p.sort_order,
           p.created_at, p.updated_at
         FROM products p
         INNER JOIN categories c ON p.category_id = c.id
         WHERE p.is_active = true AND c.is_active = true
         ORDER BY p.is_featured DESC, p.sort_order ASC, p.created_at DESC;`
      ),
      query(
        `SELECT
           id, title, message, cta_label, cta_url,
           image_url, start_at, expires_at, sort_order, created_at, updated_at
         FROM announcements
         WHERE is_active = true
           AND (expires_at IS NULL OR expires_at > NOW())
         ORDER BY sort_order ASC, created_at DESC;`
      ),
      query(
        `SELECT
           id, image_url, title, description, sort_order, created_at, updated_at
         FROM gallery_images
         WHERE is_active = true
         ORDER BY sort_order ASC, created_at DESC;`
      ),
      query(
        `SELECT
           id, customer_name, review_text, rating, source,
           is_featured, sort_order, created_at, updated_at
         FROM reviews
         WHERE is_published = true
         ORDER BY is_featured DESC, sort_order ASC, created_at DESC;`
      ),
    ]);

  const settings = settingsRes.rows[0] ?? { show_prices: true, updated_at: new Date().toISOString() };

  const payload = {
    version: 1,
    publishedAt: new Date().toISOString(),
    settings,
    categories: categoriesRes.rows,
    products: productsRes.rows,
    announcements: announcementsRes.rows,
    gallery: galleryRes.rows,
    reviews: reviewsRes.rows,
  };

  const serializedForHash = JSON.stringify({
    settings: payload.settings,
    categories: payload.categories,
    products: payload.products,
    announcements: payload.announcements,
    gallery: payload.gallery,
    reviews: payload.reviews,
  });

  payload.checksum = crypto.createHash('sha256').update(serializedForHash).digest('hex').slice(0, 16);
  payload.counts = {
    categories: payload.categories.length,
    products: payload.products.length,
    announcements: payload.announcements.length,
    gallery: payload.gallery.length,
    reviews: payload.reviews.length,
  };

  validatePublicSnapshot(payload);
  return payload;
}

export function validatePublicSnapshot(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') {
    throw new Error('Snapshot must be an object.');
  }
  const requiredArrays = ['categories', 'products', 'announcements', 'gallery', 'reviews'];
  for (const key of requiredArrays) {
    if (!Array.isArray(snapshot[key])) {
      throw new Error(`Snapshot field "${key}" must be an array.`);
    }
  }
  if (!snapshot.settings || typeof snapshot.settings.show_prices !== 'boolean') {
    throw new Error('Snapshot settings.show_prices must be a boolean.');
  }
}

async function uploadSnapshotToCloudinary(jsonString) {
  const buffer = Buffer.from(jsonString, 'utf8');

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        resource_type: 'raw',
        public_id: SNAPSHOT_PUBLIC_ID,
        overwrite: true,
        invalidate: true,
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result);
      }
    );
    stream.end(buffer);
  });
}

/**
 * Reclaims any outbox rows left in 'processing' beyond LOCK_TIMEOUT_MS
 * (e.g., if Render crashed or restarted mid-publish).
 */
export async function reclaimStaleOutboxLocks() {
  await ensureOutboxSchema();
  const { rowCount } = await query(
    `UPDATE snapshot_outbox
     SET status = 'pending',
         locked_by = NULL,
         locked_at = NULL
     WHERE status = 'processing'
       AND locked_at < NOW() - ($1::int * INTERVAL '1 millisecond');`,
    [LOCK_TIMEOUT_MS]
  );
  if (rowCount > 0) {
    console.warn(`[OUTBOX] Reclaimed ${rowCount} stale processing event(s) after worker restart.`);
  }
  return rowCount;
}

/**
 * Claims all currently due pending outbox events and publishes one consistent snapshot.
 * Uses a PostgreSQL advisory lock so concurrent workers cannot publish out of order.
 */
export async function processPendingOutboxBatch({ force = false, reason = 'outbox-worker' } = {}) {
  if (workerRunning) return getSnapshotPublishStatus();
  workerRunning = true;

  const lockClient = await pool.connect();
  const onLockClientError = (err) => {
    console.error('[OUTBOX] Checked-out lock client error:', err.code || err.message);
  };
  lockClient.on('error', onLockClientError);
  let hasAdvisoryLock = false;

  try {
    await ensureOutboxSchema(lockClient);

    const { rows: lockRows } = await lockClient.query(
      'SELECT pg_try_advisory_lock($1) AS locked;',
      [ADVISORY_LOCK_KEY]
    );
    hasAdvisoryLock = Boolean(lockRows[0]?.locked);
    if (!hasAdvisoryLock) {
      return getSnapshotPublishStatus();
    }

    await reclaimStaleOutboxLocks();

    const claimSql = force
      ? `UPDATE snapshot_outbox
         SET status = 'processing',
             locked_by = $1,
             locked_at = NOW()
         WHERE status IN ('pending', 'failed')
         RETURNING id, event_type, attempts, max_attempts;`
      : `UPDATE snapshot_outbox
         SET status = 'processing',
             locked_by = $1,
             locked_at = NOW()
         WHERE id IN (
           SELECT id FROM snapshot_outbox
           WHERE status = 'pending'
             AND next_attempt_at <= NOW()
           ORDER BY id ASC
           FOR UPDATE SKIP LOCKED
         )
         RETURNING id, event_type, attempts, max_attempts;`;

    const { rows: claimed } = await lockClient.query(claimSql, [WORKER_ID]);

    if (claimed.length === 0 && !force) {
      return getSnapshotPublishStatus();
    }

    const claimedIds = claimed.map((r) => Number(r.id));
    const maxEventId = claimedIds.length > 0 ? Math.max(...claimedIds) : 0;

    await lockClient.query(
      `UPDATE snapshot_publish_state
       SET status = 'publishing',
           last_attempt_at = NOW(),
           updated_at = NOW()
       WHERE id = 1;`
    );

    try {
      const snapshot = await buildPublicSnapshot();
      const jsonString = JSON.stringify(snapshot);
      const bytes = Buffer.byteLength(jsonString, 'utf8');

      const result = await uploadSnapshotToCloudinary(jsonString);

      await lockClient.query('BEGIN');

      if (claimedIds.length > 0) {
        await lockClient.query(
          `UPDATE snapshot_outbox
           SET status = 'published',
               processed_at = NOW(),
               locked_by = NULL,
               locked_at = NULL,
               last_error = NULL
           WHERE id = ANY($1::bigint[]);`,
          [claimedIds]
        );
      }

      // Stale-write guard: only advance publish state if maxEventId >= last_event_id
      await lockClient.query(
        `UPDATE snapshot_publish_state
         SET status = 'published',
             last_published_at = $1::timestamptz,
             last_url = $2,
             last_checksum = $3,
             last_error = NULL,
             last_event_id = GREATEST(last_event_id, $4::bigint),
             bytes = $5,
             updated_at = NOW()
         WHERE id = 1
           AND $4::bigint >= last_event_id;`,
        [snapshot.publishedAt, result.secure_url, snapshot.checksum, maxEventId, bytes]
      );

      await lockClient.query('COMMIT');

      console.log(
        `[SNAPSHOT] Published (${reason}, ${claimedIds.length} event(s)) -> ${result.secure_url} (${bytes} bytes, checksum ${snapshot.checksum})`
      );
    } catch (err) {
      await lockClient.query('ROLLBACK').catch(() => {});
      const errorMessage = err?.message || 'Unknown snapshot publishing error';
      console.error(`[SNAPSHOT ERROR] Publish failed (${reason}):`, errorMessage);

      if (claimed.length > 0) {
        for (const row of claimed) {
          const nextAttempts = Number(row.attempts) + 1;
          const isExhausted = nextAttempts >= Number(row.max_attempts);
          const backoffMs = computeBackoffMs(nextAttempts);

          await lockClient.query(
            `UPDATE snapshot_outbox
             SET status = $1,
                 attempts = $2,
                 next_attempt_at = NOW() + ($3::int * INTERVAL '1 millisecond'),
                 locked_by = NULL,
                 locked_at = NULL,
                 last_error = $4
             WHERE id = $5;`,
            [
              isExhausted ? 'failed' : 'pending',
              nextAttempts,
              isExhausted ? 0 : backoffMs,
              errorMessage,
              row.id,
            ]
          );
        }
      }

      await lockClient.query(
        `UPDATE snapshot_publish_state
         SET status = 'error',
             last_error = $1,
             updated_at = NOW()
         WHERE id = 1;`,
        [errorMessage]
      );
    }
  } finally {
    if (hasAdvisoryLock) {
      await lockClient.query('SELECT pg_advisory_unlock($1);', [ADVISORY_LOCK_KEY]).catch(() => {});
    }
    lockClient.off('error', onLockClientError);
    lockClient.release();
    workerRunning = false;
  }

  return getSnapshotPublishStatus();
}

export async function publishPublicSnapshot({ reason = 'manual' } = {}) {
  return processPendingOutboxBatch({ force: true, reason });
}

export async function retryFailedOutboxEvents() {
  await ensureOutboxSchema();
  const { rowCount } = await query(
    `UPDATE snapshot_outbox
     SET status = 'pending',
         attempts = 0,
         next_attempt_at = NOW(),
         locked_by = NULL,
         locked_at = NULL
     WHERE status = 'failed';`
  );
  if (rowCount > 0) {
    kickSnapshotWorker('admin-retry');
  }
  return { requeued: rowCount };
}

/**
 * Non-blocking nudge after a committed transaction. If the process crashes before
 * this fires, the durable row in `snapshot_outbox` is picked up on restart.
 */
export function kickSnapshotWorker(reason = 'mutation-commit') {
  if (localKickScheduled) return;
  localKickScheduled = true;
  setTimeout(() => {
    localKickScheduled = false;
    processPendingOutboxBatch({ reason }).catch((err) => {
      console.error('[OUTBOX] Background worker error:', err?.message || err);
    });
  }, 400).unref?.();
}

export function startSnapshotWorker() {
  if (pollTimer) return;
  // Immediate startup recovery for any events committed before a crash/restart
  processPendingOutboxBatch({ reason: 'startup-recovery' }).catch((err) => {
    console.error('[OUTBOX] Startup recovery error:', err?.message || err);
  });

  pollTimer = setInterval(() => {
    processPendingOutboxBatch({ reason: 'poll' }).catch((err) => {
      console.error('[OUTBOX] Poll error:', err?.message || err);
    });
  }, POLL_INTERVAL_MS);
  pollTimer.unref?.();
}

export function stopSnapshotWorker() {
  if (pollTimer) {
    clearInterval(pollTimer);
    pollTimer = null;
  }
}

export async function getSnapshotPublishStatus() {
  await ensureOutboxSchema();

  const [stateRes, countsRes, queueRes] = await Promise.all([
    query(
      `SELECT status, last_published_at, last_attempt_at, last_url, last_checksum,
              last_error, last_event_id, bytes, updated_at
       FROM snapshot_publish_state
       WHERE id = 1
       LIMIT 1;`
    ),
    query(
      `SELECT
         COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_count,
         COUNT(*) FILTER (WHERE status = 'processing')::int AS processing_count,
         COUNT(*) FILTER (WHERE status = 'failed')::int AS failed_count
       FROM snapshot_outbox;`
    ),
    query(
      `SELECT id, event_type, status, attempts, max_attempts, last_error, created_at, next_attempt_at
       FROM snapshot_outbox
       WHERE status IN ('pending', 'processing', 'failed')
       ORDER BY id DESC
       LIMIT 20;`
    ),
  ]);

  const s = stateRes.rows[0] || {};
  const c = countsRes.rows[0] || { pending_count: 0, processing_count: 0, failed_count: 0 };

  let effectiveStatus = s.status || 'idle';
  if (effectiveStatus === 'publishing' && !workerRunning) {
    const attemptAgeMs = s.last_attempt_at ? Date.now() - new Date(s.last_attempt_at).getTime() : Infinity;
    if (attemptAgeMs > 60_000) {
      effectiveStatus = s.last_published_at ? 'published' : 'idle';
    }
  }

  return {
    status: effectiveStatus,
    lastPublishedAt: s.last_published_at || null,
    lastAttemptAt: s.last_attempt_at || null,
    lastUrl: s.last_url || null,
    lastChecksum: s.last_checksum || null,
    lastError: s.last_error || null,
    lastEventId: Number(s.last_event_id || 0),
    bytes: Number(s.bytes || 0),
    pendingCount: c.pending_count,
    processingCount: c.processing_count,
    failedCount: c.failed_count,
    queue: queueRes.rows,
  };
}
