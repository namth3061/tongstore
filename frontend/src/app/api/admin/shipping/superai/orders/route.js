/** Proxy: GET /api/admin/shipping/superai/orders — đơn SuperAI đã đồng bộ về DB */
import axios from 'axios';
import { NextResponse } from 'next/server';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

function getToken(request) {
  return request.headers.get('authorization')?.replace('Bearer ', '') || '';
}

export async function GET(request) {
  const token = getToken(request);
  const { search } = new URL(request.url);
  const res = await axios.get(`${FASTAPI}/api/v1/admin/shipping/superai/orders${search}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  return NextResponse.json(res.data, { status: res.status });
}
