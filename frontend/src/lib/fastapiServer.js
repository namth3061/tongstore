/**
 * Server-only axios client for Next.js route handlers → FastAPI.
 * Uses validateStatus: always resolve so callers can forward status + body.
 */
import axios from 'axios';
import { NextResponse } from 'next/server';

/** Prefer 127.0.0.1 on Windows: Node may resolve `localhost` to ::1 while the API listens on IPv4 only. */
export const FASTAPI_BASE = process.env.FASTAPI_URL || 'http://127.0.0.1:8000';

export const fastapiClient = axios.create({
  baseURL: FASTAPI_BASE,
  validateStatus: () => true,
});

/** Strip the "Bearer " scheme case-insensitively (RFC 7235 allows lowercase). */
function extractBearer(request) {
  return (request?.headers?.get?.('authorization') || '').replace(/^Bearer\s+/i, '');
}

/** JSON requests with optional Bearer from incoming Next request. */
export function jsonHeaders(request, extra = {}) {
  const token = extractBearer(request);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

/** Multipart / file upload — do not set Content-Type (boundary). */
export function authHeadersOnly(request) {
  const token = extractBearer(request);
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function nextFromAxios(res) {
  return NextResponse.json(res.data, { status: res.status });
}

/** Use when axios throws (no HTTP response): backend down, wrong FASTAPI_URL, firewall, etc. */
export function nextOnProxyError(error) {
  const dev = process.env.NODE_ENV === 'development';
  return NextResponse.json(
    {
      message: 'Khong the ket noi toi may chu backend.',
      ...(dev && {
        hint: 'Start FastAPI on the host/port in FASTAPI_URL (see frontend/.env.local). Example: cd backend && uvicorn main:app --reload --host 0.0.0.0 --port 8000',
        ...(error?.code && { code: error.code }),
        ...(error?.message && { detail: error.message }),
      }),
    },
    { status: 502 }
  );
}
