export const AVAILABLE_SIZES = ['40', '41', '42', '43'];
export const CATEGORY_IDS = { SHOES: 'giay', BAGS: 'tui', ACCESSORIES: 'phu-kien' };

/** `category_id` từ API là UUID; dùng `category_slug` (vd. giay) để nhận diện giày. */
export function isShoesCategory(product) {
  if (!product || typeof product !== 'object') return false;
  const slug = String(product.category_slug || '').trim().toLowerCase();
  if (slug === CATEGORY_IDS.SHOES) return true;
  return String(product.category_id || '').trim().toLowerCase() === CATEGORY_IDS.SHOES;
}

/**
 * Cần chọn đơn vị/size trước khi thêm giỏ: nhiều hơn 1 SKU, hoặc danh mục giày có ít nhất 1 dòng tồn.
 * Ưu tiên `needs_variant_pick` từ `normalizeStoreProduct`.
 */
export function needsVariantPick(product) {
  if (!product || typeof product !== 'object') return false;
  if (typeof product.needs_variant_pick === 'boolean') return product.needs_variant_pick;
  const u = product.unit_stock_list;
  const n = Array.isArray(u) ? u.length : 0;
  return n > 1 || (isShoesCategory(product) && n > 0);
}
