/** Proxy: /api/admin/dashboard/orders-by-status */
import axios from 'axios';
import { NextResponse } from 'next/server';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

function getToken(request) {
  return request.headers.get('authorization')?.replace('Bearer ', '') || '';
}

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const qs = searchParams.toString();
  const token = getToken(request);
  const url = qs ? `${FASTAPI}/api/v1/admin/dashboard/orders-by-status?${qs}` : `${FASTAPI}/api/v1/admin/dashboard/orders-by-status`;
  const res = await axios.get(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  return NextResponse.json(res.data, { status: res.status });
}

export async function POST(request) {
  const token = getToken(request);
  const body = await request.json();
  const res = await axios.post(`${FASTAPI}/api/v1/admin/dashboard/orders-by-status`, body, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  return NextResponse.json(res.data, { status: res.status });
}
