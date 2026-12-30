import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildPublicSnapshot, publishPublicSnapshot } from '../services/snapshot.service.js';
import { closePool } from '../config/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const fallbackPath = path.resolve(__dirname, '../../../frontend/public/fallback-snapshot.json');

async function main() {
  try {
    const snapshot = await buildPublicSnapshot();
    await fs.writeFile(fallbackPath, `${JSON.stringify(snapshot, null, 2)}\n`, 'utf8');
    console.log(`[SNAPSHOT SCRIPT] Wrote local fallback snapshot to ${fallbackPath}`);

    const status = await publishPublicSnapshot({ reason: 'cli-script' });
    console.log('[SNAPSHOT SCRIPT] Publish status:', status);
  } finally {
    await closePool();
  }
}

main().catch((err) => {
  console.error('[SNAPSHOT SCRIPT ERROR]', err.message);
  process.exit(1);
});
