import test from 'node:test';
import assert from 'node:assert/strict';

process.env.DATABASE_URL ||= 'postgresql://user:pass@localhost:5432/testdb';
process.env.FRONTEND_URL ||= 'http://localhost:5173';
process.env.BETTER_AUTH_SECRET ||= 'a'.repeat(32);
process.env.CLOUDINARY_CLOUD_NAME ||= 'demo';
process.env.CLOUDINARY_API_KEY ||= '123456';
process.env.CLOUDINARY_API_SECRET ||= 'secret';

const { validatePublicSnapshot, computeBackoffMs } = await import(
  '../src/services/snapshot.service.js'
);
const { enqueueSnapshotOutboxEvent } = await import('../src/services/outbox.service.js');

test('snapshot.service & outbox.service', async (t) => {
  await t.test('validatePublicSnapshot accepts a valid allowlisted snapshot', () => {
    assert.doesNotThrow(() =>
      validatePublicSnapshot({
        version: 1,
        publishedAt: new Date().toISOString(),
        settings: { show_prices: true },
        categories: [],
        products: [],
        announcements: [],
        gallery: [],
        reviews: [],
      })
    );
  });

  await t.test('validatePublicSnapshot rejects missing arrays or invalid settings', () => {
    assert.throws(() => validatePublicSnapshot(null));
    assert.throws(() =>
      validatePublicSnapshot({
        settings: { show_prices: true },
        categories: [],
        products: 'not-an-array',
        announcements: [],
        gallery: [],
        reviews: [],
      })
    );
    assert.throws(() =>
      validatePublicSnapshot({
        settings: {},
        categories: [],
        products: [],
        announcements: [],
        gallery: [],
        reviews: [],
      })
    );
  });

  await t.test('computeBackoffMs returns exponential delays capped at 300s', () => {
    assert.equal(computeBackoffMs(1), 5000);
    assert.equal(computeBackoffMs(2), 15000);
    assert.equal(computeBackoffMs(3), 45000);
    assert.equal(computeBackoffMs(4), 120000);
    assert.equal(computeBackoffMs(5), 300000);
    assert.equal(computeBackoffMs(10), 300000);
  });

  await t.test('enqueueSnapshotOutboxEvent rejects missing transaction client', async () => {
    await assert.rejects(
      () => enqueueSnapshotOutboxEvent(null, 'product:create'),
      /requires an active transaction client/
    );
  });
});
