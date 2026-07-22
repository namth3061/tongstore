/** Proxy: GET (info) + POST /register webhook SuperAI */
import axios from 'axios';
import { NextResponse } from 'next/server';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

function getToken(request) {
  return request.headers.get('authorization')?.replace('Bearer ', '') || '';
}

export async function GET(request) {
  const token = getToken(request);
  const res = await axios.get(`${FASTAPI}/api/v1/admin/shipping/superai/webhook`, {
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
  const res = await axios.post(
    `${FASTAPI}/api/v1/admin/shipping/superai/webhook/register`,
    {},
    {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      validateStatus: () => true,
    },
  );
  return NextResponse.json(res.data, { status: res.status });
}
