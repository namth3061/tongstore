/**
 * GET /api/categories
 * Proxy → FastAPI /api/v1/categories
 */
import { NextResponse } from 'next/server';
import { fastapiClient } from '@/lib/fastapiServer';

export async function GET() {
  try {
    const res = await fastapiClient.get('/api/v1/categories');
    const data = res.data ?? {};
    const categories = data.data ?? data.categories ?? (Array.isArray(data) ? data : []);
    return NextResponse.json({ categories, data: categories }, { status: res.status });
  } catch (error) {
    return NextResponse.json({ categories: [], data: [] }, { status: 500 });
  }
}
