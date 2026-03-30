/**
 * GET /api/products
 * Proxy → FastAPI /api/v1/products
 */
import { NextResponse } from 'next/server';
import { fastapiClient } from '@/lib/fastapiServer';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const qs = searchParams.toString();
  const path = qs ? `/api/v1/products?${qs}` : '/api/v1/products';

  const res = await fastapiClient.get(path);
  const data = res.data ?? {};
  return NextResponse.json(
    {
      products: data.data ?? [],
      total: data.total,
      page: data.page,
      limit: data.limit,
      total_pages: data.total_pages,
    },
    { status: res.status },
  );
}
