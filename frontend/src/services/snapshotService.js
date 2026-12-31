const SNAPSHOT_STORAGE_KEY = 'fp:public-snapshot:v1';
const MEMORY_TTL_MS = 10_000;
const FETCH_TIMEOUT_MS = 8000;

const configuredSnapshotUrl = (import.meta.env.VITE_SNAPSHOT_URL || '').trim();
const devFallbackApiBase = (
  import.meta.env.DEV
    ? import.meta.env.VITE_BACKEND_URL || import.meta.env.VITE_API_URL || 'http://localhost:5000'
    : ''
).replace(/\/+$/, '');

let memorySnapshot = null;
let memoryLoadedAt = 0;
let inFlightPromise = null;

function isValidSnapshot(data) {
  return Boolean(
    data &&
      typeof data === 'object' &&
      Array.isArray(data.products) &&
      Array.isArray(data.categories) &&
      Array.isArray(data.announcements) &&
      Array.isArray(data.gallery) &&
      Array.isArray(data.reviews) &&
      data.settings &&
      typeof data.settings.show_prices === 'boolean'
  );
}

function readLocalSnapshot() {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(SNAPSHOT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return isValidSnapshot(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

function writeLocalSnapshot(snapshot) {
  if (typeof window === 'undefined' || !isValidSnapshot(snapshot)) return;
  try {
    window.localStorage.setItem(SNAPSHOT_STORAGE_KEY, JSON.stringify(snapshot));
  } catch {
    // Ignore quota or private-browsing storage errors.
  }
}

async function fetchJsonWithTimeout(url, signal) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  const onParentAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      window.clearTimeout(timeoutId);
      throw new DOMException('Aborted', 'AbortError');
    }
    signal.addEventListener('abort', onParentAbort, { once: true });
  }

  try {
    const response = await fetch(url, {
      method: 'GET',
      cache: 'no-cache',
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const data = await response.json();
    if (!isValidSnapshot(data)) throw new Error('Invalid snapshot schema');
    return data;
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onParentAbort);
  }
}

async function fetchBestSnapshot(signal) {
  const candidates = [];
  if (configuredSnapshotUrl) {
    // 15-second cache-buster so Cloudinary CDN edge nodes don't serve stale JSON after an admin publish
    const sep = configuredSnapshotUrl.includes('?') ? '&' : '?';
    candidates.push(`${configuredSnapshotUrl}${sep}t=${Math.floor(Date.now() / 15000)}`);
  } else if (devFallbackApiBase) {
    candidates.push(`${devFallbackApiBase}/api/snapshot/public`);
  }
  candidates.push('/fallback-snapshot.json');

  for (const url of candidates) {
    try {
      const data = await fetchJsonWithTimeout(url, signal);
      // Avoid overwriting a richer cached snapshot with an empty initial fallback
      const cached = readLocalSnapshot();
      const hasContent =
        data.products.length > 0 ||
        data.categories.length > 0 ||
        data.reviews.length > 0 ||
        data.gallery.length > 0;

      if (!hasContent && cached && cached.products.length > 0) {
        return cached;
      }

      memorySnapshot = data;
      memoryLoadedAt = Date.now();
      writeLocalSnapshot(data);
      return data;
    } catch (error) {
      if (error?.name === 'AbortError' && signal?.aborted) throw error;
    }
  }

  const stored = readLocalSnapshot();
  if (stored) {
    memorySnapshot = stored;
    memoryLoadedAt = Date.now();
    return stored;
  }

  return {
    version: 1,
    publishedAt: null,
    settings: { show_prices: true },
    categories: [],
    products: [],
    announcements: [],
    gallery: [],
    reviews: [],
  };
}

export async function getPublicSnapshot({ signal } = {}) {
  if (memorySnapshot && Date.now() - memoryLoadedAt < MEMORY_TTL_MS) {
    return memorySnapshot;
  }

  if (!inFlightPromise) {
    inFlightPromise = fetchBestSnapshot(signal).finally(() => {
      inFlightPromise = null;
    });
  }

  return inFlightPromise;
}

export function getCachedSnapshotSync() {
  if (memorySnapshot) return memorySnapshot;
  const stored = readLocalSnapshot();
  if (stored) {
    memorySnapshot = stored;
    memoryLoadedAt = Date.now();
  }
  return stored;
}

export function appendPublishedReviewToSnapshotCache(review) {
  if (!review) return;
  const current = getCachedSnapshotSync();
  if (!current) return;
  const updated = {
    ...current,
    reviews: [review, ...current.reviews.filter((item) => item.id !== review.id)],
  };
  memorySnapshot = updated;
  memoryLoadedAt = Date.now();
  writeLocalSnapshot(updated);
}

export function paginateItems(items, params = {}) {
  const page = Math.max(1, Number.parseInt(params.page, 10) || 1);
  const limit = Math.max(1, Math.min(100, Number.parseInt(params.limit, 10) || 20));
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const start = (page - 1) * limit;

  return {
    success: true,
    data: items.slice(start, start + limit),
    pagination: {
      total,
      page,
      limit,
      totalPages,
    },
  };
}

export function filterProducts(products, params = {}) {
  let list = products;
  if (params.category) {
    const target = String(params.category).trim().toLowerCase();
    list = list.filter(
      (p) =>
        String(p.category_slug || '').toLowerCase() === target ||
        String(p.category_id || '').toLowerCase() === target
    );
  }
  if (params.featured !== undefined && params.featured !== null) {
    const want = String(params.featured) === 'true' || params.featured === true;
    list = list.filter((p) => Boolean(p.is_featured) === want);
  }
  if (params.available !== undefined && params.available !== null) {
    const want = String(params.available) === 'true' || params.available === true;
    list = list.filter((p) => Boolean(p.is_available) === want);
  }
  if (params.search) {
    const term = String(params.search).trim().toLowerCase();
    if (term) {
      list = list.filter(
        (p) =>
          String(p.name || '').toLowerCase().includes(term) ||
          String(p.description || '').toLowerCase().includes(term)
      );
    }
  }
  return list;
}
