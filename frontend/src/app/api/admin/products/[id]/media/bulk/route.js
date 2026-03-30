/** Proxy: /api/admin/products/[id]/media/bulk */
import axios from 'axios';
import { NextResponse } from 'next/server';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

function getToken(request) {
  return request.headers.get('authorization')?.replace('Bearer ', '') || '';
}

export async function POST(request, { params }) {
  const token = getToken(request);
  const { id } = await params;
  const body = await request.json();

  const res = await axios.post(`${FASTAPI}/api/v1/admin/products/${id}/media/bulk`, body, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });

  return NextResponse.json(res.data, { status: res.status });
}
