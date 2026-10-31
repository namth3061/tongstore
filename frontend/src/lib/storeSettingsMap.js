/**
 * Chuẩn hóa payload GET /api/v1/settings/group/{group} → map key → value.
 * Hỗ trợ nhiều dạng: `data`, `settings`, hoặc phần tử có `key` / `setting_key`.
 */
export function settingsPayloadToMap(payload) {
  if (!payload || typeof payload !== 'object') return {};
  const raw = payload.data ?? payload.settings ?? payload.items;
  const items = Array.isArray(raw) ? raw : [];
  const map = {};
  for (const item of items) {
    const key = item?.key ?? item?.setting_key;
    if (key == null || String(key).trim() === '') continue;
    const val = item?.value ?? item?.val;
    map[String(key)] = val != null ? String(val) : '';
  }
  return map;
}

/** Gộp map general + contact thành state dùng cho StoreShellProvider (khớp DEFAULT_SITE_SETTINGS). */
export function buildInitialSiteSettings(generalMap = {}, contactMap = {}) {
  return {
    storeName: generalMap.store_name || 'TongStore',
    storeTagline: generalMap.store_tagline || 'Giày và túi xách cao cấp.',
    logoUrl: generalMap.logo_url || 'https://img.logoipsum.com/296.svg',
    footerText: generalMap.footer_text || '',
    // Mặc định bật; chỉ tắt khi admin lưu cart_enabled = "false".
    cartEnabled: generalMap.cart_enabled !== 'false',
    hotline: contactMap.hotline || '',
    phone: contactMap.phone || '',
    email: contactMap.email || '',
    address: contactMap.address || '',
    zaloUrl: contactMap.zalo_url || '',
    messengerUrl: contactMap.messenger_url || '',
    facebookUrl: contactMap.facebook_url || '',
  };
}
