/** Proxy: /api/admin/customers/[id] */
import axios from 'axios';
import { NextResponse } from 'next/server';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

function getToken(request) {
  return request.headers.get('authorization')?.replace('Bearer ', '') || '';
}

function toNextResponse(res) {
  if (res.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  return NextResponse.json(res.data, { status: res.status });
}

export async function GET(request, { params }) {
  const { searchParams } = new URL(request.url);
  const qs = searchParams.toString();
  const token = getToken(request);
  const { id } = await params;
  if (!id) {
    return NextResponse.json({ detail: 'Customer id is required.' }, { status: 400 });
  }
  const url = qs ? `${FASTAPI}/api/v1/admin/customers/${id}?${qs}` : `${FASTAPI}/api/v1/admin/customers/${id}`;
  const res = await axios.get(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  return toNextResponse(res);
}

export async function PUT(request, { params }) {
  const token = getToken(request);
  const { id } = await params;
  if (!id) {
    return NextResponse.json({ detail: 'Customer id is required.' }, { status: 400 });
  }
  const body = await request.json();
  const res = await axios.put(`${FASTAPI}/api/v1/admin/customers/${id}`, body, {
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  return toNextResponse(res);
}

export async function DELETE(request, { params }) {
  const token = getToken(request);
  const { id } = await params;
  if (!id) {
    return NextResponse.json({ detail: 'Customer id is required.' }, { status: 400 });
  }
  const res = await axios.delete(`${FASTAPI}/api/v1/admin/customers/${id}`, {
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    validateStatus: () => true,
  });
  return toNextResponse(res);
}
