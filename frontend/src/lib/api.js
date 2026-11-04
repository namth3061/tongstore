/**
 * Central API client — calls same-origin Next.js routes (/api/*).
 * Do not point the browser at FASTAPI_URL; proxies use it on the server only.
 */
import axios from 'axios';

const BASE = '/api';

/** Fired before `localStorage.clear()` when a storefront request with Bearer gets 401 (hết hạn / thu hồi). */
export const STOREFRONT_SESSION_EXPIRED_EVENT = 'storefront-session-expired';

function clearStorefrontLocalStorageOnSessionExpired() {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent(STOREFRONT_SESSION_EXPIRED_EVENT));
  try {
    localStorage.clear();
  } catch {
    /* ignore quota / private mode */
  }
}

function query(params = {}) {
  const qs = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== null && v !== undefined && v !== '') qs.set(k, String(v));
  });
  const str = qs.toString();
  return str ? `?${str}` : '';
}

function formatAxiosError(err) {
  if (!axios.isAxiosError(err) || !err.response) {
    return err.message || 'Request failed';
  }
  const d = err.response.data;
  const detail = d?.detail;
  if (typeof detail === 'string' && detail.trim()) return detail.trim();
  if (Array.isArray(detail) && detail.length > 0) {
    const parts = detail
      .map((item) => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          const loc = Array.isArray(item.loc) ? item.loc.join('.') : '';
          const msg = typeof item.msg === 'string' ? item.msg.trim() : '';
          if (loc && msg) return `${loc}: ${msg}`;
          return msg;
        }
        return '';
      })
      .filter(Boolean);
    if (parts.length) return parts.join('; ');
  }
  if (typeof d?.message === 'string' && d.message.trim()) return d.message.trim();
  return `HTTP ${err.response.status}`;
}

/** Core axios wrapper → Next /api/* */
async function apiFetch(path, options = {}) {
  const url = `${BASE}${path}`;
  const method = (options.method || 'GET').toLowerCase();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  const authHeader = headers.Authorization || headers.authorization;
  const hadBearer =
    typeof authHeader === 'string' && /^Bearer\s+\S/i.test(authHeader.trim());

  let data = options.body;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      /* leave as string */
    }
  }

  try {
    const res = await axios({
      url,
      method,
      headers,
      data: ['get', 'head'].includes(method) ? undefined : data,
    });
    return res.data;
  } catch (err) {
    if (axios.isAxiosError(err) && err.response?.status === 401 && hadBearer) {
      clearStorefrontLocalStorageOnSessionExpired();
    }
    throw new Error(formatAxiosError(err));
  }
}

function normalizeProductLookupKey(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function normalizeProductResponse(payload) {
  if (!payload || typeof payload !== 'object') return payload;

  const candidate = [
    payload.data,
    payload.product,
    payload.result,
  ].find((item) => item && typeof item === 'object' && !Array.isArray(item));

  return candidate || payload;
}

function resolveProductId(product) {
  if (!product || typeof product !== 'object') return '';
  const id = product.id ?? product.product_id ?? product._id ?? '';
  return String(id || '').trim();
}

function toStoreNumber(value, fallback = 0) {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function sortUnitStockList(list) {
  return [...list].sort((a, b) => {
    const na = parseFloat(String(a.label).replace(',', '.'));
    const nb = parseFloat(String(b.label).replace(',', '.'));
    if (Number.isFinite(na) && Number.isFinite(nb) && na !== nb) return na - nb;
    return String(a.label).localeCompare(String(b.label), 'vi');
  });
}

/**
 * Normalize product payload from API for storefront (pricing, media, per-unit stock).
 */
export function normalizeStoreProduct(raw) {
  const productId = resolveProductId(raw);
  const mediaList = Array.isArray(raw?.media)
    ? raw.media
    : Array.isArray(raw?.media_items)
      ? raw.media_items
      : [];
  const normalizedMedia = mediaList
    .map((m, idx) => ({
      id: m?.id || `${productId || 'media'}-${idx}`,
      url: String(m?.url || '').trim(),
      type: m?.type || 'image',
    }))
    .filter((m) => !!m.url);

  const listPrice = toStoreNumber(raw?.price, 0);
  const discountPercent = Math.min(100, Math.max(0, toStoreNumber(raw?.discount_percent, 0)));
  const sellPrice = toStoreNumber(raw?.sell_price ?? raw?.price, 0);

  const rawUnits = Array.isArray(raw?.product_units) ? raw.product_units : [];
  const categorySlugLo = String(raw?.category_slug ?? '').trim().toLowerCase();
  const isGiayCategory =
    categorySlugLo === 'giay' || String(raw?.category_id ?? '').trim().toLowerCase() === 'giay';

  /** Tên hiển thị phải là Unit gắn với unit_id (SKU/size), không dùng unit_default (vd. Cái). */
  let mappedUnits = rawUnits
    .map((u) => {
      const unitId = String(u.unit_id ?? '').trim();
      const label = String(u.unit_name ?? '').trim();
      const unitType = String(u.unit_type ?? '').toLowerCase();
      return {
        unitId,
        label: label || '—',
        quantity: Math.max(0, toStoreNumber(u.quantity_per_unit, 0)),
        isDefault: !!u.is_default,
        unitType,
      };
    })
    .filter((u) => u.unitId);

  /** Giày: chỉ giữ đơn vị custom (size) khi có; không so UUID category_id với 'giay'. */
  if (isGiayCategory) {
    const customOnly = mappedUnits.filter((r) => r.unitType === 'custom');
    if (customOnly.length) mappedUnits = customOnly;
  }

  const unitStockList = sortUnitStockList(
    mappedUnits.map(({ unitId, label, quantity, isDefault }) => ({
      unitId,
      label,
      quantity,
      isDefault,
    })),
  );
  const defaultUnitId =
    unitStockList.find((u) => u.isDefault)?.unitId || unitStockList[0]?.unitId || '';

  /** Nhiều SKU (M/L, size giày…) hoặc giày có danh sách tồn → bắt buộc chọn variant. */
  const needs_variant_pick =
    unitStockList.length > 1 || (isGiayCategory && unitStockList.length > 0);

  return {
    ...raw,
    id: productId,
    slug: raw?.slug || '',
    category_slug: String(raw?.category_slug ?? '').trim(),
    needs_variant_pick,
    name: raw?.name || raw?.title || raw?.product_name || 'Sản phẩm',
    brand: raw?.brand || raw?.brand_name || '',
    description: raw?.description || raw?.content || '',
    category_id: raw?.category_id || raw?.category?.id || raw?.category || '',
    image: raw?.image || raw?.primary_image || raw?.thumbnail || normalizedMedia[0]?.url || '',
    tiktok_url: raw?.tiktok_url || '',
    list_price: listPrice,
    discount_percent: discountPercent,
    sell_price: sellPrice,
    price: sellPrice,
    media: normalizedMedia,
    unit_stock_list: unitStockList,
    default_unit_id: defaultUnitId,
  };
}

// ── Products ──────────────────────────────────────────────────────────────────

/**
 * @param {Object} [p]
 * @param {string}  [p.category_id]
 * @param {string}  [p.search]
 * @param {string}  [p.brand]
 * @param {number}  [p.price_min]
 * @param {number}  [p.price_max]
 * @param {string}  [p.sort]   - price_asc | price_desc | name_asc | newest
 * @param {number}  [page=1]
 * @param {number}  [pageSize=12]
 */
export async function getProducts(p = {}, page = 1, pageSize = 12) {
  return apiFetch(`/products${query({ ...p, page, page_size: pageSize })}`);
}

/** @param {string} slugOrId @param {string} [productUuid] */
export async function getProduct(slugOrId, productUuid) {
  const key = String(slugOrId ?? '').trim();
  if (!key) throw new Error('Missing product identifier');
  const headers = {};
  if (productUuid) headers['X-Product-UUID'] = productUuid;
  try {
    const payload = await apiFetch(`/products/${key}`, { headers });
    return normalizeProductResponse(payload);
  } catch (firstError) {
    const normalizedKey = normalizeProductLookupKey(key);
    if (!normalizedKey || normalizedKey === key) {
      throw firstError;
    }
    const payload = await apiFetch(`/products/${normalizedKey}`, { headers });
    return normalizeProductResponse(payload);
  }
}

/** @param {string} id @param {number} [limit=20] @param {string} [productUuid] */
export async function getRelatedProducts(id, limit = 20, productUuid) {
  const safeId = String(id || '').trim();
  if (!safeId) return { products: [], total: 0 };
  const headers = {};
  if (productUuid) headers['X-Product-UUID'] = productUuid;
  try {
    return await apiFetch(`/products/${encodeURIComponent(safeId)}/related${query({ limit })}`, { headers });
  } catch {
    return { products: [], total: 0 };
  }
}

// ── Categories ─────────────────────────────────────────────────────────────────

export async function getCategories() {
  return apiFetch('/categories');
}

// ── Slides ────────────────────────────────────────────────────────────────────

export async function getSlides() {
  return apiFetch('/slides');
}

// ── Public Settings ───────────────────────────────────────────────────────────

/** @param {string} group */
export async function getSettingsByGroup(group) {
  return apiFetch(`/settings/group/${group}`);
}

// ── Orders ────────────────────────────────────────────────────────────────────

/**
 * @param {{ items: Array, customer_name?: string, customer_phone?: string, customer_address?: string }} data
 */
export async function createOrder(data) {
  const token = _getToken();
  return apiFetch('/orders', {
    method: 'POST',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: JSON.stringify(data),
  });
}

export async function getMyOrders(params = {}) {
  const token = _getToken();
  return apiFetch(`/orders/me${query(params)}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
  });
}

export async function updateMyOrderStatus(id, status) {
  const token = _getToken();
  return apiFetch(`/orders/me/${id}/status`, {
    method: 'PATCH',
    headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    body: JSON.stringify({ status }),
  });
}

// ── Auth ───────────────────────────────────────────────────────────────────────

/** Login — returns { access_token, token_type, user } */
export async function login(phone, password, recaptchaToken = null) {
  return apiFetch('/users/login', {
    method: 'POST',
    body: JSON.stringify({ phone, password, recaptcha_token: recaptchaToken }),
  });
}

/** Register — returns { id, phone, full_name, role } */
export async function register(fullName, phone, password, email = null) {
  const body = { full_name: fullName, phone, password };
  if (email && String(email).trim()) body.email = String(email).trim();
  return apiFetch('/users/register', {
    method: 'POST',
    body: JSON.stringify(body),
  });
}

/** Get current user — requires token in Authorization header */
export async function getMe() {
  const token = _getToken();
  // Never send "Bearer null": the 401 it triggers would wipe a guest's cart/wishlist.
  return apiFetch('/users/me', {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });
}

/** Get current customer (storefront auth) — BFF /api/me → FastAPI customers/me */
export async function getCustomerMe() {
  const token = _getToken();
  if (!token) return null;
  return apiFetch('/me', {
    headers: { Authorization: `Bearer ${token}` },
  });
}

/** Logout current user */
export async function logoutUser() {
  const token = _getToken();
  if (!token) return null; // nothing to revoke; avoid a "Bearer null" 401 that wipes localStorage
  return apiFetch('/users/logout', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}` },
  });
}

// ── Token helpers (localStorage) ──────────────────────────────────────────────

const TOKEN_KEY = 'auth_token';
const USER_KEY  = 'auth_user';

export function getToken()         { return _getToken(); }
export function getStoredUser()     { return _getUser();  }
export function setAuth(token, user) { _setToken(token); _setUser(user); }
export function clearAuth()        { _clearToken(); _clearUser(); }
export function isAuthenticated()  { return !!_getToken(); }

/** Admin/staff must not use storefront customer session (/khach-hang, Header, …). */
export function isStorefrontCustomerUser(user) {
  if (!user || typeof user !== 'object') return false;
  const r = String(user.role ?? '').toLowerCase();
  return r !== 'admin';
}

function _getToken() {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem(TOKEN_KEY) || null;
}

function _setToken(token) {
  if (typeof window === 'undefined') return;
  // Guard against setAuth(undefined/null): localStorage would store the literal
  // string "undefined"/"null", which reads back as a truthy (but bogus) token.
  if (token == null || token === '') {
    localStorage.removeItem(TOKEN_KEY);
    return;
  }
  localStorage.setItem(TOKEN_KEY, String(token));
}

function _clearToken() {
  if (typeof window !== 'undefined') localStorage.removeItem(TOKEN_KEY);
}

function _getUser() {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try { return JSON.parse(raw); } catch { return null; }
}

function _setUser(user) {
  if (typeof window !== 'undefined') localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function _clearUser() {
  if (typeof window !== 'undefined') localStorage.removeItem(USER_KEY);
}

// ── Default apiClient object ───────────────────────────────────────────────────
export const apiClient = {
  getProducts,
  getProduct,
  getRelatedProducts,
  getCategories,
  getSlides,
  getSettingsByGroup,
  createOrder,
  getMyOrders,
  updateMyOrderStatus,
  login,
  register,
  getMe,
  getCustomerMe,
  logoutUser,
  getToken,
};

export { resolveProductId };
