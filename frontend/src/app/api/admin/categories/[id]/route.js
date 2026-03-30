/** Proxy: /api/admin/categories/[id] */
import axios from 'axios';
import { NextResponse } from 'next/server';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

function getToken(request) {
  return request.headers.get('authorization')?.replace('Bearer ', '') || '';
}

export async function GET(request, { params }) {
  const { searchParams } = new URL(request.url);
  const qs = searchParams.toString();
  const token = getToken(request);
  const { id } = await params;
  const url = qs ? `${FASTAPI}/api/v1/admin/categories/${id}?${qs}` : `${FASTAPI}/api/v1/admin/categories/${id}`;
  const res = await axios.get(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  return NextResponse.json(res.data, { status: res.status });
}

export async function POST(request, { params }) {
  const token = getToken(request);
  const { id } = await params;
  const body = await request.json();
  const res = await axios.post(`${FASTAPI}/api/v1/admin/categories/${id}`, body, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  return NextResponse.json(res.data, { status: res.status });
}

async function forwardPut(request, params) {
  const token = getToken(request);
  const { id } = await params;
  const body = await request.json();
  const res = await axios.put(`${FASTAPI}/api/v1/admin/categories/${id}`, body, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  return NextResponse.json(res.data, { status: res.status });
}

export async function PUT(request, { params }) {
  return forwardPut(request, params);
}

/** FastAPI admin route uses PUT; accept PATCH from older clients. */
export async function PATCH(request, { params }) {
  return forwardPut(request, params);
}

export async function DELETE(request, { params }) {
  const token = getToken(request);
  const { id } = await params;
  const res = await axios.delete(`${FASTAPI}/api/v1/admin/categories/${id}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  if (res.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  return NextResponse.json(res.data, { status: res.status });
}
