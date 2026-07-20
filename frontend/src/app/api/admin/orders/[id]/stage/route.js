/** Proxy: PATCH /api/admin/orders/[id]/stage → FastAPI admin order stage update. */
import axios from 'axios';
import { NextResponse } from 'next/server';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

function getToken(request) {
  return request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || '';
}

export async function PATCH(request, { params }) {
  const token = getToken(request);
  const { id } = await params;
  const body = await request.json().catch(() => ({}));
  const res = await axios.patch(`${FASTAPI}/api/v1/admin/orders/${id}/stage`, body, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  return NextResponse.json(res.data, { status: res.status });
}
