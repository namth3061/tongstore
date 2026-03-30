/**
 * GET /api/products/[id]
 * Proxy → FastAPI /api/v1/products/:id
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

export async function GET(request, { params }) {
  const { id } = await params;
  const decodedId = decodeRepeatedly(id);
  const safeId = encodeURIComponent(decodedId);
  const normalizedId = normalizeProductLookupKey(decodedId);
  const safeNormalizedId = encodeURIComponent(normalizedId);
  const { searchParams } = new URL(request.url);
  const qs = searchParams.toString() ? `?${searchParams.toString()}` : '';
  const uuidHeader = request.headers.get('x-product-uuid');
  const headers = uuidHeader ? { 'X-Product-UUID': uuidHeader } : {};

  let res = await fastapiClient.get(`/api/v1/products/${safeId}${qs}`, { headers });

  if (res.status >= 400 && normalizedId) {
    res = await fastapiClient.get(`/api/v1/products/${safeNormalizedId}${qs}`, { headers });
  }

  if (res.status >= 400) {
    return NextResponse.json({ detail: 'Product not found' }, { status: res.status });
  }

  return NextResponse.json(res.data);
}
