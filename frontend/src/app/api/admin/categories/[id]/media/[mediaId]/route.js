/** Proxy: /api/admin/categories/[id]/media/[mediaId] */
import axios from 'axios';
import { NextResponse } from 'next/server';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

function getToken(request) {
  return request.headers.get('authorization')?.replace('Bearer ', '') || '';
}

// FastAPI exposes this update as PATCH only, so PUT here forwards as PATCH.
export async function PUT(request, { params }) {
  const token = getToken(request);
  const { id, mediaId } = await params;
  const body = await request.json();

  const res = await axios.patch(
    `${FASTAPI}/api/v1/admin/categories/${id}/media/${mediaId}`,
    body,
    {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      validateStatus: () => true,
    }
  );

  return NextResponse.json(res.data, { status: res.status });
}

export async function DELETE(request, { params }) {
  const token = getToken(request);
  const { id, mediaId } = await params;

  const res = await axios.delete(`${FASTAPI}/api/v1/admin/categories/${id}/media/${mediaId}`, {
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
