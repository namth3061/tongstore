/**
 * Admin API client — calls Next.js API proxy routes (/api/admin/*).
 * Server routes forward to FastAPI using FASTAPI_URL; the browser only hits same-origin /api.
 * Authenticated requests use the admin Bearer token.
 */
import axios from 'axios';

const PROXY_BASE = '/api';

const TOKEN_KEY = 'admin_auth_token';
const USER_KEY  = 'admin_auth_user';
const LEGACY_TOKEN_KEY = 'auth_token';
const LEGACY_USER_KEY  = 'auth_user';

/** Build query string, skipping null/undefined */
function query(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') qs.set(k, String(v));
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

/**
 * Normalize list responses so admin pages can read consistent shape.
 * Returns an object containing:
 * - [key]: array items
 * - total: total number of items
 * plus original response fields when available.
 */
function normalizeList(payload, key) {
  if (Array.isArray(payload)) {
    return { [key]: payload, total: payload.length };
  }

  if (!payload || typeof payload !== 'object') {
    return { [key]: [], total: 0 };
  }

  const list = [
    payload[key],
    payload.items,
    payload.data,
    payload.results,
    payload.rows,
  ].find(Array.isArray) || [];

  const totalRaw =
    payload.total ??
    payload.count ??
    payload.total_count ??
    payload.pagination?.total ??
    list.length;

  const total = Number.isFinite(Number(totalRaw)) ? Number(totalRaw) : list.length;

  return {
    ...payload,
    [key]: list,
    total,
  };
}

function formatApiErrorMessage(errPayload, status) {
  const fallback = `HTTP ${status}`;
  if (!errPayload) return fallback;

  const detail = errPayload.detail;
  if (typeof detail === 'string' && detail.trim()) {
    return detail.trim();
  }

  if (Array.isArray(detail) && detail.length > 0) {
    const messages = detail
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (!item || typeof item !== 'object') return '';

        const loc = Array.isArray(item.loc) ? item.loc.join('.') : '';
        const msg = typeof item.msg === 'string' ? item.msg.trim() : '';
        if (loc && msg) return `${loc}: ${msg}`;
        return msg || '';
      })
      .filter(Boolean);

    if (messages.length > 0) return messages.join('; ');
  }

  if (typeof errPayload.message === 'string' && errPayload.message.trim()) {
    return errPayload.message.trim();
  }

  return fallback;
}

/**
 * Build an Error for a failed response, and on 401 clear auth + bounce to login.
 * Single source of truth so the success and network-error paths never diverge.
 */
function raiseApiError(status, errPayload) {
  if (status === 401) {
    _clearToken();
    _clearUser();
    if (typeof window !== 'undefined' && !window.location.pathname.startsWith('/admin/login')) {
      window.location.replace('/admin/login');
    }
  }
  const e = new Error(formatApiErrorMessage(errPayload, status));
  e.status = status;
  e.raw = errPayload;
  return e;
}

/** Core axios wrapper — routes through Next.js proxy with Bearer token */
async function adminFetch(path, options = {}) {
  const token = _getToken();
  const url = `${PROXY_BASE}${path}`;
  const isFormData = options?.body instanceof FormData;
  const method = (options.method || 'GET').toUpperCase();

  const headers = {
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  if (!isFormData) {
    headers['Content-Type'] = 'application/json';
  }

  let data = options.body;
  if (!isFormData && typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      /* keep string */
    }
  }

  try {
    const res = await axios({
      url,
      method,
      headers,
      data: method === 'GET' || method === 'HEAD' ? undefined : data,
      validateStatus: () => true,
    });

    if (res.status === 204) return null;
    if (res.status >= 400) throw raiseApiError(res.status, res.data);

    return res.data;
  } catch (err) {
    // Our own thrown error already carries status/raw — propagate unchanged.
    if (err instanceof Error && typeof err.status === 'number') throw err;
    // Network error (no response) — nothing to format.
    if (!axios.isAxiosError(err) || !err.response) throw err;
    // Defensive: axios rejected with a response (custom validateStatus/interceptor).
    throw raiseApiError(err.response.status, err.response.data);
  }
}

// ── Auth ───────────────────────────────────────────────────────────────────────

/** Login admin user — public proxy route; never sends existing token */
export async function adminLogin(email, password, recaptchaToken = null) {
  try {
    const res = await axios.post(
      `${PROXY_BASE}/admin/login`,
      { email, password, recaptcha_token: recaptchaToken },
      {
        headers: { 'Content-Type': 'application/json' },
        validateStatus: () => true,
      },
    );
    if (res.status >= 400) {
      const e = new Error(formatApiErrorMessage(res.data, res.status));
      e.status = res.status;
      e.raw = res.data;
      throw e;
    }
    return res.data;
  } catch (err) {
    if (!axios.isAxiosError(err) || !err.response) throw err;
    const e = new Error(formatApiErrorMessage(err.response.data, err.response.status));
    e.status = err.response.status;
    e.raw = err.response.data;
    throw e;
  }
}

/** Logout — always clears auth even if token is invalid */
export async function adminLogout() {
  const token = _getToken();
  try {
    await axios.post(
      `${PROXY_BASE}/admin/logout`,
      {},
      {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        validateStatus: () => true,
      },
    );
  } catch { /* swallow network errors */ }
  _clearToken();
  _clearUser();
}

/** Get current user */
export async function adminGetMe() {
  return adminFetch('/admin/me');
}

// ── Categories ──────────────────────────────────────────────────────────────────

export async function adminGetCategories() {
  return normalizeList(await adminFetch('/admin/categories'), 'categories');
}

export async function adminGetCategory(id) {
  return adminFetch(`/admin/categories/${id}`);
}

export async function adminCreateCategory(data) {
  return adminFetch('/admin/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function adminUpdateCategory(id, data) {
  return adminFetch(`/admin/categories/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function adminDeleteCategory(id) {
  return adminFetch(`/admin/categories/${id}`, { method: 'DELETE' });
}

export async function adminGetCategoryMedia(categoryId, params = {}) {
  return normalizeList(await adminFetch(`/admin/categories/${categoryId}/media${query(params)}`), 'data');
}

export async function adminCreateCategoryMedia(categoryId, data) {
  return adminFetch(`/admin/categories/${categoryId}/media`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function adminDeleteCategoryMedia(categoryId, mediaId) {
  return adminFetch(`/admin/categories/${categoryId}/media/${mediaId}`, { method: 'DELETE' });
}

// ── Products ────────────────────────────────────────────────────────────────────

export async function adminGetProducts(params = {}) {
  return normalizeList(await adminFetch(`/admin/products${query(params)}`), 'products');
}

export async function adminGetProduct(id) {
  return adminFetch(`/admin/products/${id}`);
}

export async function adminCreateProduct(data) {
  return adminFetch('/admin/products', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function adminUpdateProduct(id, data) {
  return adminFetch(`/admin/products/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function adminDeleteProduct(id) {
  return adminFetch(`/admin/products/${id}`, { method: 'DELETE' });
}

export async function adminCheckProductDelete(id) {
  return adminFetch(`/admin/products/${id}?delete-check=1`);
}

export async function adminGetProductMedia(productId, params = {}) {
  return normalizeList(await adminFetch(`/admin/products/${productId}/media${query(params)}`), 'data');
}

export async function adminCreateProductMedia(productId, data) {
  return adminFetch(`/admin/products/${productId}/media`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function adminCreateProductMediaBulk(productId, items) {
  return adminFetch(`/admin/products/${productId}/media/bulk`, {
    method: 'POST',
    body: JSON.stringify({ items }),
  });
}

export async function adminUpdateProductMedia(productId, mediaId, data) {
  return adminFetch(`/admin/products/${productId}/media/${mediaId}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function adminDeleteProductMedia(productId, mediaId) {
  return adminFetch(`/admin/products/${productId}/media/${mediaId}`, { method: 'DELETE' });
}

const UPLOAD_CONCURRENCY = 3;

/**
 * Where the browser PUTs: explicit NEXT_PUBLIC_UPLOAD_BASE_URL wins; on a real domain use the
 * same-origin path (nginx routes /api/v1/uploads/direct/ → FastAPI, avoids http/https mixed
 * content); on localhost dev use the absolute FastAPI URL from the backend.
 */
function resolveUploadUrl(target) {
  const base = (process.env.NEXT_PUBLIC_UPLOAD_BASE_URL || '').replace(/\/+$/, '');
  if (base && target.upload_path) return `${base}${target.upload_path}`;
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  const isLocal = !host || host === 'localhost' || host === '127.0.0.1';
  if (!isLocal && target.upload_path) return target.upload_path;
  return target.upload_url;
}

/** PUT one file's raw bytes to its presigned URL (straight to FastAPI, not via Next proxy). */
async function putToPresignedUrl(file, target) {
  const res = await axios({
    url: resolveUploadUrl(target),
    method: target.method || 'PUT',
    headers: target.headers || { 'Content-Type': target.content_type },
    data: file,
    maxBodyLength: Infinity,
    maxContentLength: Infinity,
    validateStatus: () => true,
  });
  if (res.status >= 400) {
    const payload =
      res.status === 413 && typeof res.data !== 'object'
        ? { detail: `Tệp "${file.name}" quá lớn, máy chủ từ chối (413).` }
        : res.data;
    throw raiseApiError(res.status, payload);
  }
  return res.data;
}

/**
 * Upload media via presigned URLs: 1 small JSON request to get signed URLs,
 * then each file is PUT separately (no multipart, no proxy buffering → no 413/OOM).
 */
export async function adminUploadProductMedia(files) {
  const list = Array.from(files || []);
  if (!list.length) return { files: [], data: [], urls: [], url: '', total: 0 };

  const presign = await adminFetch('/admin/uploads/presign', {
    method: 'POST',
    body: JSON.stringify({
      files: list.map((f) => ({
        name: f.name || '',
        content_type: f.type || 'application/octet-stream',
        size: f.size,
      })),
    }),
  });
  const targets = Array.isArray(presign?.files) ? presign.files : [];
  if (targets.length !== list.length) throw new Error('Không lấy được link upload.');

  const uploadedFiles = new Array(list.length);
  let next = 0;
  const worker = async () => {
    while (next < list.length) {
      const i = next++;
      const t = targets[i];
      await putToPresignedUrl(list[i], t);
      uploadedFiles[i] = {
        filename: t.filename,
        original_name: t.original_name,
        content_type: t.content_type,
        url: t.url,
        type: t.type,
      };
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(UPLOAD_CONCURRENCY, list.length) }, worker)
  );

  const urls = uploadedFiles.map((item) => item?.url).filter(Boolean);

  // Keep legacy keys for admin screens that still read `urls/url/data`.
  return {
    files: uploadedFiles,
    data: uploadedFiles,
    urls,
    url: urls[0] || '',
    total: uploadedFiles.length,
  };
}

// ── Orders ──────────────────────────────────────────────────────────────────────

export async function adminGetOrders(params = {}) {
  return normalizeList(await adminFetch(`/admin/orders${query(params)}`), 'orders');
}

export async function adminGetOrder(id) {
  return adminFetch(`/admin/orders/${id}`);
}

export async function adminUpdateOrderStatus(id, status) {
  return adminFetch(`/admin/orders/${id}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  });
}

export async function adminUpdateOrderStage(id, data) {
  // data: { order_stage, order_stage_note }
  return adminFetch(`/admin/orders/${id}/stage`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}

export async function adminDeleteOrder(id) {
  return adminFetch(`/admin/orders/${id}`, { method: 'DELETE' });
}

export async function adminCreateOrder(data) {
  return adminFetch('/admin/orders', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function adminGetSuperAiCarriers() {
  return adminFetch('/admin/shipping/superai/carriers');
}

export async function adminSyncOrderSuperAi(id) {
  return adminFetch(`/admin/orders/${id}/sync-superai`, { method: 'POST' });
}

export async function adminGetSuperAiWebhook() {
  return adminFetch('/admin/shipping/superai/webhook');
}

export async function adminRegisterSuperAiWebhook() {
  return adminFetch('/admin/shipping/superai/webhook', { method: 'POST' });
}

export async function adminGetSuperAiOrders(params = {}) {
  return normalizeList(await adminFetch(`/admin/shipping/superai/orders${query(params)}`), 'data');
}

export async function adminEditOrder(id, data) {
  return adminFetch(`/admin/orders/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

// ── Customers ───────────────────────────────────────────────────────────────────

export async function adminGetCustomers(params = {}) {
  return normalizeList(await adminFetch(`/admin/customers${query(params)}`), 'customers');
}

export async function adminGetCustomer(id) {
  return adminFetch(`/admin/customers/${id}`);
}

export async function adminCreateCustomer(data) {
  return adminFetch('/admin/customers', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function adminUpdateCustomer(id, data) {
  return adminFetch(`/admin/customers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function adminDeleteCustomer(id) {
  return adminFetch(`/admin/customers/${id}`, { method: 'DELETE' });
}

// ── Users ────────────────────────────────────────────────────────────────────────

export async function adminGetUsers(params = {}) {
  return normalizeList(await adminFetch(`/admin/users${query(params)}`), 'users');
}

export async function adminGetUserById(id) {
  return adminFetch(`/admin/users/${id}`);
}

export async function adminCreateUser(data) {
  return adminFetch('/admin/users', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function adminUpdateUser(id, data) {
  return adminFetch(`/admin/users/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function adminDeleteUser(id) {
  return adminFetch(`/admin/users/${id}`, { method: 'DELETE' });
}

// ── Units ────────────────────────────────────────────────────────────────────────

export async function adminGetUnits() {
  return normalizeList(await adminFetch('/admin/units'), 'units');
}

export async function adminCreateUnit(data) {
  return adminFetch('/admin/units', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function adminUpdateUnit(id, data) {
  return adminFetch(`/admin/units/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function adminDeleteUnit(id) {
  return adminFetch(`/admin/units/${id}`, { method: 'DELETE' });
}

// ── Inventory ───────────────────────────────────────────────────────────────────

export async function adminGetInventory(params = {}) {
  return normalizeList(await adminFetch(`/admin/inventory${query(params)}`), 'items');
}

export async function adminAdjustStock(productId, data) {
  return adminFetch(`/admin/inventory/${productId}/adjust`, {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function adminGetStockHistory(productId) {
  return adminFetch(`/admin/inventory/${productId}/history`);
}

// ── Slides ────────────────────────────────────────────────────────────────────────

export async function adminGetSlides(params = {}) {
  return normalizeList(await adminFetch(`/admin/slides${query(params)}`), 'slides');
}

export async function adminGetSlide(id) {
  return adminFetch(`/admin/slides/${id}`);
}

export async function adminCreateSlide(data) {
  return adminFetch('/admin/slides', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function adminUpdateSlide(id, data) {
  return adminFetch(`/admin/slides/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function adminDeleteSlide(id) {
  return adminFetch(`/admin/slides/${id}`, { method: 'DELETE' });
}

// ── Settings ─────────────────────────────────────────────────────────────────────

export async function adminGetSettings(params = {}) {
  return adminFetch(`/admin/settings${query(params)}`);
}

export async function adminGetSetting(key) {
  return adminFetch(`/admin/settings/${key}`);
}

export async function adminGetSettingsByGroup(group) {
  return adminFetch(`/admin/settings/group/${group}`);
}

export async function adminUpsertSetting(key, data) {
  return adminFetch(`/admin/settings/${key}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function adminDeleteSetting(key) {
  return adminFetch(`/admin/settings/${key}`, { method: 'DELETE' });
}

// ── Dashboard ───────────────────────────────────────────────────────────────────

export async function adminGetDashboardSummary() {
  return adminFetch('/admin/dashboard/summary');
}

export async function adminGetDashboardRevenue(params = {}) {
  return adminFetch(`/admin/dashboard/revenue${query(params)}`);
}

export async function adminGetDashboardOrdersByStatus(params = {}) {
  return adminFetch(`/admin/dashboard/orders-by-status${query(params)}`);
}

export async function adminGetDashboardTopProducts(params = {}) {
  return adminFetch(`/admin/dashboard/top-products${query(params)}`);
}

export async function adminGetDashboardRecentOrders(params = {}) {
  return adminFetch(`/admin/dashboard/recent-orders${query(params)}`);
}

// ── Token helpers ────────────────────────────────────────────────────────────────

export function adminGetToken()     { return _getToken(); }
export function adminGetStoredUser() { return _getUser(); }
export function adminSetAuth(token, user) { _setToken(token); _setUser(user); }
export function adminClearAuth()    { _clearToken(); _clearUser(); }
export function adminIsAuthenticated() { return !!_getToken(); }

function _getToken() {
  if (typeof window === 'undefined') return null;

  const token = localStorage.getItem(TOKEN_KEY);
  if (token) return token;

  const legacyToken = localStorage.getItem(LEGACY_TOKEN_KEY);
  const legacyUserRaw = localStorage.getItem(LEGACY_USER_KEY);
  if (!legacyToken || !legacyUserRaw) return null;

  try {
    const legacyUser = JSON.parse(legacyUserRaw);
    if (String(legacyUser?.role ?? '').toLowerCase() === 'admin') {
      localStorage.setItem(TOKEN_KEY, legacyToken);
      localStorage.setItem(USER_KEY, legacyUserRaw);
      return legacyToken;
    }
  } catch {
    return null;
  }

  return null;
}
function _setToken(t) {
  if (typeof window !== 'undefined') localStorage.setItem(TOKEN_KEY, t);
}
function _clearToken() {
  if (typeof window !== 'undefined') localStorage.removeItem(TOKEN_KEY);
}
function _getUser() {
  if (typeof window === 'undefined') return null;

  const raw = localStorage.getItem(USER_KEY);
  if (raw) {
    try { return JSON.parse(raw); } catch { return null; }
  }

  const legacyRaw = localStorage.getItem(LEGACY_USER_KEY);
  if (!legacyRaw) return null;

  try {
    const legacyUser = JSON.parse(legacyRaw);
    if (String(legacyUser?.role ?? '').toLowerCase() === 'admin') {
      localStorage.setItem(USER_KEY, legacyRaw);
      return legacyUser;
    }
  } catch {
    return null;
  }

  return null;
}
function _setUser(u) {
  if (typeof window !== 'undefined') localStorage.setItem(USER_KEY, JSON.stringify(u));
}
function _clearUser() {
  if (typeof window !== 'undefined') localStorage.removeItem(USER_KEY);
}

export const adminApi = {
  login: adminLogin,
  logout: adminLogout,
  getMe: adminGetMe,
  getCategories: adminGetCategories,
  getCategory: adminGetCategory,
  createCategory: adminCreateCategory,
  updateCategory: adminUpdateCategory,
  deleteCategory: adminDeleteCategory,
  getCategoryMedia: adminGetCategoryMedia,
  createCategoryMedia: adminCreateCategoryMedia,
  deleteCategoryMedia: adminDeleteCategoryMedia,
  getProducts: adminGetProducts,
  getProduct: adminGetProduct,
  createProduct: adminCreateProduct,
  updateProduct: adminUpdateProduct,
  deleteProduct: adminDeleteProduct,
  checkProductDelete: adminCheckProductDelete,
  getProductMedia: adminGetProductMedia,
  createProductMedia: adminCreateProductMedia,
  createProductMediaBulk: adminCreateProductMediaBulk,
  updateProductMedia: adminUpdateProductMedia,
  deleteProductMedia: adminDeleteProductMedia,
  uploadProductMedia: adminUploadProductMedia,
  getOrders: adminGetOrders,
  getOrder: adminGetOrder,
  createOrder: adminCreateOrder,
  getSuperAiCarriers: adminGetSuperAiCarriers,
  syncOrderSuperAi: adminSyncOrderSuperAi,
  getSuperAiWebhook: adminGetSuperAiWebhook,
  registerSuperAiWebhook: adminRegisterSuperAiWebhook,
  getSuperAiOrders: adminGetSuperAiOrders,
  editOrder: adminEditOrder,
  updateOrderStatus: adminUpdateOrderStatus,
  updateOrderStage: adminUpdateOrderStage,
  deleteOrder: adminDeleteOrder,
  getCustomers: adminGetCustomers,
  getCustomer: adminGetCustomer,
  createCustomer: adminCreateCustomer,
  updateCustomer: adminUpdateCustomer,
  deleteCustomer: adminDeleteCustomer,
  getUsers: adminGetUsers,
  getUserById: adminGetUserById,
  createUser: adminCreateUser,
  updateUser: adminUpdateUser,
  deleteUser: adminDeleteUser,
  getUnits: adminGetUnits,
  createUnit: adminCreateUnit,
  updateUnit: adminUpdateUnit,
  deleteUnit: adminDeleteUnit,
  getInventory: adminGetInventory,
  adjustStock: adminAdjustStock,
  getStockHistory: adminGetStockHistory,
  getSlides: adminGetSlides,
  getSlide: adminGetSlide,
  createSlide: adminCreateSlide,
  updateSlide: adminUpdateSlide,
  deleteSlide: adminDeleteSlide,
  getSettings: adminGetSettings,
  getSetting: adminGetSetting,
  getSettingsByGroup: adminGetSettingsByGroup,
  upsertSetting: adminUpsertSetting,
  deleteSetting: adminDeleteSetting,
  getDashboardSummary: adminGetDashboardSummary,
  getDashboardRevenue: adminGetDashboardRevenue,
  getDashboardOrdersByStatus: adminGetDashboardOrdersByStatus,
  getDashboardTopProducts: adminGetDashboardTopProducts,
  getDashboardRecentOrders: adminGetDashboardRecentOrders,
};
