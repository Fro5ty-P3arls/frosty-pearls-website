import { apiClient, toFormData } from './apiClient';
import {
  appendPublishedReviewToSnapshotCache,
  filterProducts,
  getCachedSnapshotSync,
  getPublicSnapshot,
  paginateItems,
} from './snapshotService';

/**
 * Health check endpoints (Admin / Diagnostics)
 */
export const healthApi = {
  check: (options) => apiClient.get('/api/health', options),
  checkDb: (options) => apiClient.get('/api/health/db', options),
  checkCloudinary: (options) => apiClient.get('/api/health/cloudinary', options),
};

/**
 * Static Public Snapshot Admin API
 */
export const snapshotApi = {
  getStatus: (options) => apiClient.get('/api/snapshot/admin/status', options),
  publishNow: (options) => apiClient.post('/api/snapshot/admin/publish', {}, options),
  retryFailed: (options) => apiClient.post('/api/snapshot/admin/retry', {}, options),
};

/**
 * Better Auth authentication endpoints
 */
export const authApi = {
  signIn: ({ email, password }, options) =>
    apiClient.post('/api/auth/sign-in/email', { email, password }, options),

  signOut: (options) =>
    apiClient.post('/api/auth/sign-out', {}, options),

  getSession: (options) =>
    apiClient.get('/api/auth/get-session', options),

  forgotPassword: ({ email, redirectTo }, options) =>
    apiClient.post('/api/auth-ext/forgot-password', { email, redirectTo }, options),

  resetPassword: ({ newPassword, token }, options) =>
    apiClient.post('/api/auth/reset-password', { newPassword, token }, options),
};

/**
 * Admin profile & account management endpoints
 */
export const adminApi = {
  getMe: (options) => apiClient.get('/api/admin/me', options),
  listAccounts: (options) => apiClient.get('/api/admin/accounts', options),
  createAccount: (data, options) => apiClient.post('/api/admin/accounts', data, options),
  setAccountStatus: (id, is_active, options) =>
    apiClient.patch(`/api/admin/accounts/${id}/status`, { is_active }, options),
};

/**
 * Admin dashboard statistics
 */
export const dashboardApi = {
  getStats: (options) => apiClient.get('/api/admin/dashboard/stats', options),
};

/**
 * Products API (public reads from static CDN snapshot; admin writes/reads via Render)
 */
export const productsApi = {
  // Public (Snapshot-backed)
  list: async (params = {}, options = {}) => {
    const snapshot = await getPublicSnapshot(options);
    const filtered = filterProducts(snapshot.products, params);
    return paginateItems(filtered, params);
  },

  getCachedList: (params = {}) => {
    const snapshot = getCachedSnapshotSync();
    if (!snapshot) return null;
    return paginateItems(filterProducts(snapshot.products, params), params);
  },

  getByIdentifier: async (identifier, options = {}) => {
    const snapshot = await getPublicSnapshot(options);
    const key = String(identifier || '').trim().toLowerCase();
    const match = snapshot.products.find(
      (p) => String(p.id || '').toLowerCase() === key || String(p.slug || '').toLowerCase() === key
    );
    if (!match) {
      const err = new Error('Product not found.');
      err.status = 404;
      throw err;
    }
    return { success: true, data: match };
  },

  // Admin
  adminList: (params, options) =>
    apiClient.get('/api/products/admin', { ...options, params }),

  adminGet: (id, options) =>
    apiClient.get(`/api/products/admin/${id}`, options),

  create: (data, options) =>
    apiClient.post('/api/products', toFormData(data), options),

  update: (id, data, options) =>
    apiClient.patch(`/api/products/${id}`, toFormData(data), options),

  remove: (id, options) =>
    apiClient.delete(`/api/products/${id}`, options),

  setAvailability: (id, isAvailable, options) =>
    apiClient.patch(`/api/products/${id}/availability`, { isAvailable }, options),

  setFeatured: (id, isFeatured, options) =>
    apiClient.patch(`/api/products/${id}/featured`, { isFeatured }, options),
};

/**
 * Categories API (public reads from static CDN snapshot; admin writes/reads via Render)
 */
export const categoriesApi = {
  // Public (Snapshot-backed)
  list: async (params = {}, options = {}) => {
    const snapshot = await getPublicSnapshot(options);
    return paginateItems(snapshot.categories, params);
  },

  getByIdentifier: async (identifier, options = {}) => {
    const snapshot = await getPublicSnapshot(options);
    const key = String(identifier || '').trim().toLowerCase();
    const match = snapshot.categories.find(
      (c) => String(c.id || '').toLowerCase() === key || String(c.slug || '').toLowerCase() === key
    );
    if (!match) {
      const err = new Error('Category not found.');
      err.status = 404;
      throw err;
    }
    return { success: true, data: match };
  },

  // Admin
  adminList: (params, options) =>
    apiClient.get('/api/categories/admin', { ...options, params }),

  adminGet: (id, options) =>
    apiClient.get(`/api/categories/admin/${id}`, options),

  create: (data, options) =>
    apiClient.post('/api/categories', toFormData(data), options),

  update: (id, data, options) =>
    apiClient.patch(`/api/categories/${id}`, toFormData(data), options),

  remove: (id, options) =>
    apiClient.delete(`/api/categories/${id}`, options),
};

/**
 * Announcements API (public reads from static CDN snapshot; admin writes/reads via Render)
 */
export const announcementsApi = {
  // Public (Snapshot-backed)
  list: async (params = {}, options = {}) => {
    const snapshot = await getPublicSnapshot(options);
    return paginateItems(snapshot.announcements, params);
  },

  getById: async (id, options = {}) => {
    const snapshot = await getPublicSnapshot(options);
    const match = snapshot.announcements.find((a) => String(a.id) === String(id));
    if (!match) {
      const err = new Error('Announcement not found.');
      err.status = 404;
      throw err;
    }
    return { success: true, data: match };
  },

  // Admin
  adminList: (params, options) =>
    apiClient.get('/api/announcements/admin', { ...options, params }),

  adminGet: (id, options) =>
    apiClient.get(`/api/announcements/admin/${id}`, options),

  create: (data, options) =>
    apiClient.post('/api/announcements', toFormData(data), options),

  update: (id, data, options) =>
    apiClient.patch(`/api/announcements/${id}`, toFormData(data), options),

  remove: (id, options) =>
    apiClient.delete(`/api/announcements/${id}`, options),
};

/**
 * Gallery API (public reads from static CDN snapshot; admin writes/reads via Render)
 */
export const galleryApi = {
  // Public (Snapshot-backed)
  list: async (params = {}, options = {}) => {
    const snapshot = await getPublicSnapshot(options);
    return paginateItems(snapshot.gallery, params);
  },

  // Admin
  adminList: (params, options) =>
    apiClient.get('/api/gallery/admin', { ...options, params }),

  adminGet: (id, options) =>
    apiClient.get(`/api/gallery/admin/${id}`, options),

  create: (data, options) =>
    apiClient.post('/api/gallery', toFormData(data), options),

  update: (id, data, options) =>
    apiClient.patch(`/api/gallery/${id}`, toFormData(data), options),

  remove: (id, options) =>
    apiClient.delete(`/api/gallery/${id}`, options),
};

/**
 * Reviews API (public reads from static CDN snapshot; submissions & admin via Render)
 */
export const reviewsApi = {
  // Public (Snapshot-backed)
  list: async (params = {}, options = {}) => {
    const snapshot = await getPublicSnapshot(options);
    let list = snapshot.reviews;
    if (params.featured !== undefined && params.featured !== null) {
      const want = String(params.featured) === 'true' || params.featured === true;
      list = list.filter((r) => Boolean(r.is_featured) === want);
    }
    return paginateItems(list, params);
  },

  // Public submission (writes to Render + updates local snapshot cache)
  submit: async (data, options) => {
    const response = await apiClient.post('/api/reviews', data, options);
    if (response?.data) {
      appendPublishedReviewToSnapshotCache(response.data);
    }
    return response;
  },

  // Admin
  adminList: (params, options) =>
    apiClient.get('/api/reviews/admin', { ...options, params }),

  adminGet: (id, options) =>
    apiClient.get(`/api/reviews/admin/${id}`, options),

  create: (data, options) =>
    apiClient.post('/api/reviews/admin', data, options),

  update: (id, data, options) =>
    apiClient.patch(`/api/reviews/${id}`, data, options),

  remove: (id, options) =>
    apiClient.delete(`/api/reviews/${id}`, options),
};

/**
 * Site Settings API (public reads from static CDN snapshot; admin via Render)
 */
export const settingsApi = {
  getPublic: async (options = {}) => {
    const snapshot = await getPublicSnapshot(options);
    return { success: true, data: snapshot.settings };
  },
  getAdmin: (options) => apiClient.get('/api/settings/admin', options),
  update: (data, options) => apiClient.patch('/api/settings/admin', data, options),
};

export const api = {
  health: healthApi,
  snapshot: snapshotApi,
  auth: authApi,
  admin: adminApi,
  dashboard: dashboardApi,
  products: productsApi,
  categories: categoriesApi,
  announcements: announcementsApi,
  gallery: galleryApi,
  reviews: reviewsApi,
  settings: settingsApi,
};

export default api;
