/** Proxy: /api/admin/orders/[id] */
import axios from 'axios';
import { NextResponse } from 'next/server';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

function getToken(request) {
  return request.headers.get('authorization')?.replace('Bearer ', '') || '';
}

export async function GET(request, { params }) {
  const token = getToken(request);
  const { id } = await params;
  const res = await axios.get(`${FASTAPI}/api/v1/admin/orders/${id}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  return NextResponse.json(res.data, { status: res.status });
}

export async function PATCH(request, { params }) {
  const token = getToken(request);
  const { id } = await params;
  const body = await request.json();
  const res = await axios.patch(`${FASTAPI}/api/v1/admin/orders/${id}/shipping`, body, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  return NextResponse.json(res.data, { status: res.status });
}

export async function PUT(request, { params }) {
  const token = getToken(request);
  const { id } = await params;
  const body = await request.json();
  const res = await axios.put(`${FASTAPI}/api/v1/admin/orders/${id}`, body, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  return NextResponse.json(res.data, { status: res.status });
}

export async function DELETE(request, { params }) {
  const token = getToken(request);
  const { id } = await params;
  const res = await axios.delete(`${FASTAPI}/api/v1/admin/orders/${id}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  return NextResponse.json(res.data, { status: res.status });
}
