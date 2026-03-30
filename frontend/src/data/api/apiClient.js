/**
 * API Client — calls Next.js API routes (/api/*).
 * Next.js proxies these internally to FastAPI.
 */
import axios from 'axios';

const BASE_PATH = '/api';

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
  return d?.message || `HTTP ${err.response.status}`;
}

async function apiFetch(path, options = {}) {
  const url = `${BASE_PATH}${path}`;
  const method = (options.method || 'GET').toLowerCase();
  const headers = { 'Content-Type': 'application/json', ...options.headers };

  let data = options.body;
  if (typeof data === 'string') {
    try {
      data = JSON.parse(data);
    } catch {
      /* keep */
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
    throw new Error(formatAxiosError(err));
  }
}

export const apiClient = {
  getProducts(params = {}, page = 1, pageSize = 12) {
    return apiFetch(`/products${query({ ...params, page, page_size: pageSize })}`);
  },
  async getProduct(id) {
    const key = String(id ?? '').trim();
    if (!key) throw new Error('Missing product identifier');
    return apiFetch(`/products/${encodeURIComponent(key)}`);
  },
  getRelatedProducts(id, limit = 20) {
    return apiFetch(`/products/${encodeURIComponent(String(id ?? ''))}/related${query({ limit })}`);
  },
  getCategories() {
    return apiFetch('/categories');
  },
  getSlides() {
    return apiFetch('/slides');
  },
  createOrder(data) {
    return apiFetch('/orders', { method: 'POST', body: JSON.stringify(data) });
  },
};

export default apiClient;
