/** Proxy: /api/admin/settings/[key] */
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
    { message: 'Khong the ket noi toi may chu backend.' },
    { status: 502 }
  );
}

function toNextResponse(res) {
  if (res.status === 204) {
    return new NextResponse(null, { status: 204 });
  }
  return NextResponse.json(res.data, { status: res.status });
}

export async function GET(request, { params }) {
  try {
    const token = getToken(request);
    const { key } = await params;
    if (!key) {
      return NextResponse.json({ detail: 'Setting key is required.' }, { status: 400 });
    }
    const res = await axios.get(`${FASTAPI}/api/v1/admin/settings/${key}`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      validateStatus: () => true,
    });
    return toNextResponse(res);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function PUT(request, { params }) {
  try {
    const token = getToken(request);
    const { key } = await params;
    if (!key) {
      return NextResponse.json({ detail: 'Setting key is required.' }, { status: 400 });
    }
    const body = await safeParseJsonBody(request);
    const res = await axios.put(`${FASTAPI}/api/v1/admin/settings/${key}`, body, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      validateStatus: () => true,
    });
    return toNextResponse(res);
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(request, { params }) {
  try {
    const token = getToken(request);
    const { key } = await params;
    if (!key) {
      return NextResponse.json({ detail: 'Setting key is required.' }, { status: 400 });
    }
    const res = await axios.delete(`${FASTAPI}/api/v1/admin/settings/${key}`, {
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      validateStatus: () => true,
    });
    return toNextResponse(res);
  } catch (error) {
    return errorResponse(error);
  }
}
