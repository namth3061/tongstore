/** Proxy: /api/admin/orders/[id]/status */
import axios from 'axios';
import { NextResponse } from 'next/server';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

function getToken(request) {
  return request.headers.get('authorization')?.replace('Bearer ', '') || '';
}

async function safeParseJsonBody(request) {
  const contentType = request.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    return {};
  }

  try {
    return await request.json();
  } catch {
    return {};
  }
}

function errorResponse(error) {
  if (error?.response) {
    return NextResponse.json(error.response.data, { status: error.response.status });
  }
  return NextResponse.json(
    { message: 'Không thể kết nối tới máy chủ backend.' },
    { status: 502 }
  );
}

export async function GET(request, { params }) {
  try {
    const { searchParams } = new URL(request.url);
    const qs = searchParams.toString();
    const token = getToken(request);
    const { id } = await params;
    const url = qs ? `${FASTAPI}/api/v1/admin/orders/${id}/status?${qs}` : `${FASTAPI}/api/v1/admin/orders/${id}/status`;
    const res = await axios.get(url, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      validateStatus: () => true,
    });
    return NextResponse.json(res.data, { status: res.status });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request, { params }) {
  try {
    const token = getToken(request);
    const { id } = await params;
    const body = await safeParseJsonBody(request);
    const res = await axios.post(`${FASTAPI}/api/v1/admin/orders/${id}/status`, body, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      validateStatus: () => true,
    });
    return NextResponse.json(res.data, { status: res.status });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PATCH(request, { params }) {
  try {
    const token = getToken(request);
    const { id } = await params;
    const body = await safeParseJsonBody(request);
    const res = await axios.patch(`${FASTAPI}/api/v1/admin/orders/${id}/status`, body, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      validateStatus: () => true,
    });
    return NextResponse.json(res.data, { status: res.status });
  } catch (error) {
    return errorResponse(error);
  }
}
