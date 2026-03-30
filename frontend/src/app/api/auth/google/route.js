/** Proxy: /api/auth/google → FastAPI /api/v1/customers/auth/google */
import { NextResponse } from 'next/server';
import { fastapiClient, jsonHeaders } from '@/lib/fastapiServer';

export async function POST(request) {
  const body = await request.json();
  const res = await fastapiClient.post('/api/v1/customers/auth/google', body, {
    headers: jsonHeaders(request),
  });
  return NextResponse.json(res.data, { status: res.status });
}
