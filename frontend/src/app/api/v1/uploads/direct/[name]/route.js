/**
 * Fallback for presigned uploads: PUT /api/v1/uploads/direct/{name}?exp&max&sig
 *
 * Normally nginx routes this path straight to FastAPI. If a request lands on Next.js instead
 * (nginx not updated, or site opened via IP:port without nginx), stream the body through to
 * FastAPI — no buffering in Node, so large files don't OOM. Signature is verified by FastAPI.
 */
import { NextResponse } from 'next/server';
import { FASTAPI_BASE } from '@/lib/fastapiServer';

export const dynamic = 'force-dynamic';

export async function PUT(request, { params }) {
  const { name } = await params;
  const { search } = new URL(request.url);
  const headers = { 'Content-Type': request.headers.get('content-type') || 'application/octet-stream' };
  const len = request.headers.get('content-length');
  if (len) headers['Content-Length'] = len;

  try {
    const res = await fetch(
      `${FASTAPI_BASE}/api/v1/uploads/direct/${encodeURIComponent(name)}${search}`,
      { method: 'PUT', headers, body: request.body, duplex: 'half' }
    );
    const text = await res.text();
    return new NextResponse(text, {
      status: res.status,
      headers: { 'Content-Type': res.headers.get('content-type') || 'application/json' },
    });
  } catch (error) {
    return NextResponse.json(
      { detail: 'Không thể kết nối tới máy chủ upload.', error: error?.message },
      { status: 502 }
    );
  }
}
