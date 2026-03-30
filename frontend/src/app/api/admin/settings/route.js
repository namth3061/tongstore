/** Proxy: /api/admin/settings */
import axios from 'axios';
import { NextResponse } from 'next/server';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

function getToken(request) {
  return request.headers.get('authorization')?.replace('Bearer ', '') || '';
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

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const qs = searchParams.toString();
    const token = getToken(request);
    const url = qs ? `${FASTAPI}/api/v1/admin/settings?${qs}` : `${FASTAPI}/api/v1/admin/settings`;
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
