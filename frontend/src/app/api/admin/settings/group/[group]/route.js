/** Proxy: /api/admin/settings/group/[group] */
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

export async function GET(request, { params }) {
  try {
    const token = getToken(request);
    const { group } = await params;
    if (!group) {
      return NextResponse.json({ detail: 'Group is required.' }, { status: 400 });
    }
    const res = await axios.get(`${FASTAPI}/api/v1/admin/settings/group/${group}`, {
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
