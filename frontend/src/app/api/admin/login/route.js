/**
 * Admin Login proxy: POST /api/admin/login
 * → FastAPI /api/v1/admin/auth/login  (public, no auth header needed)
 */
import axios from 'axios';
import { NextResponse } from 'next/server';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

export async function POST(request) {
  const body = await request.json();
  const res = await axios.post(`${FASTAPI}/api/v1/admin/auth/login`, body, {
    headers: { 'Content-Type': 'application/json' },
    validateStatus: () => true,
  });
  return NextResponse.json(res.data, { status: res.status });
}
