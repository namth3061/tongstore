export function getProductPath(product) {
  const rawSlug = String(product?.slug || '').trim();
  if (rawSlug) {
    return `/san-pham/${encodeURIComponent(rawSlug)}`;
  }

  const fallbackId = String(product?.id || '').trim();
  if (!fallbackId) return '';
  return `/san-pham/${encodeURIComponent(fallbackId)}`;
}

