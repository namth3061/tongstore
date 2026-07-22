/** Proxy: POST /api/admin/orders/[id]/sync-superai → FastAPI đồng bộ vận đơn SuperAI. */
import axios from 'axios';
import { NextResponse } from 'next/server';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

function getToken(request) {
  return request.headers.get('authorization')?.replace(/^Bearer\s+/i, '') || '';
}

export async function POST(request, { params }) {
  const token = getToken(request);
  const { id } = await params;
  const res = await axios.post(
    `${FASTAPI}/api/v1/admin/orders/${id}/sync-superai`,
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
