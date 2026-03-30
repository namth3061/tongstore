/**
 * GET /api/products/[id]/related
 * Proxy → FastAPI /api/v1/products/:id/related
 */
import { NextResponse } from 'next/server';
import { fastapiClient } from '@/lib/fastapiServer';

function decodeRepeatedly(value, max = 3) {
  let current = String(value ?? '');
  for (let i = 0; i < max; i += 1) {
    try {
      const decoded = decodeURIComponent(current);
      if (decoded === current) break;
      current = decoded;
    } catch {
      break;
    }
  }
  return current;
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

function resolveProductUuid(payload) {
  const candidate = payload?.data || payload?.product || payload?.result || payload;
  if (!candidate || typeof candidate !== 'object') return '';
  return String(candidate.id ?? candidate.product_id ?? candidate._id ?? '').trim();
}

async function fetchRelated(identifier, qs, productUuid) {
  return fastapiClient.get(`/api/v1/products/${identifier}/related${qs}`, {
    headers: {
      ...(productUuid ? { 'X-Product-UUID': productUuid } : {}),
    },
  });
}

export async function GET(request, { params }) {
  const { id } = await params;
  const decodedId = decodeRepeatedly(id);
  const safeId = encodeURIComponent(decodedId);
  const normalizedId = normalizeProductLookupKey(decodedId);
  const safeNormalizedId = encodeURIComponent(normalizedId);
  const { searchParams } = new URL(request.url);
  const qs = searchParams.toString() ? `?${searchParams.toString()}` : '';

  const headerUuid = request.headers.get('x-product-uuid') || '';
  let res = await fetchRelated(safeId, qs, headerUuid);
  if (res.status >= 200 && res.status < 300) {
    return NextResponse.json(res.data);
  }

  if (normalizedId) {
    res = await fetchRelated(safeNormalizedId, qs, headerUuid);
    if (res.status >= 200 && res.status < 300) {
      return NextResponse.json(res.data);
    }
  }

  let productRes = await fastapiClient.get(`/api/v1/products/${safeId}`, {
    headers: {
      ...(headerUuid ? { 'X-Product-UUID': headerUuid } : {}),
    },
  });

  if (productRes.status >= 400 && normalizedId) {
    productRes = await fastapiClient.get(`/api/v1/products/${safeNormalizedId}`, {
      headers: {
        ...(headerUuid ? { 'X-Product-UUID': headerUuid } : {}),
      },
    });
  }

  if (productRes.status >= 400) {
    return NextResponse.json({ products: [], total: 0 }, { status: 200 });
  }

  const resolvedUuid = resolveProductUuid(productRes.data);
  if (!resolvedUuid) {
    return NextResponse.json({ detail: 'Product not found' }, { status: 404 });
  }

  res = await fetchRelated(encodeURIComponent(resolvedUuid), qs, resolvedUuid);
  if (res.status >= 400) {
    return NextResponse.json({ products: [], total: 0 }, { status: 200 });
  }

  return NextResponse.json(res.data ?? { products: [], total: 0 }, { status: 200 });
}
