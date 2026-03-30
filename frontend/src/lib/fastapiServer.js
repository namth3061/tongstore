/**
 * Server-only axios client for Next.js route handlers → FastAPI.
 * Uses validateStatus: always resolve so callers can forward status + body.
 */
import axios from 'axios';
import { NextResponse } from 'next/server';

export const FASTAPI_BASE = process.env.FASTAPI_URL || 'http://localhost:8000';

export const fastapiClient = axios.create({
  baseURL: FASTAPI_BASE,
  validateStatus: () => true,
});

/** JSON requests with optional Bearer from incoming Next request. */
export function jsonHeaders(request, extra = {}) {
  const token = request?.headers?.get?.('authorization')?.replace('Bearer ', '') || '';
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...extra,
  };
}

/** Multipart / file upload — do not set Content-Type (boundary). */
export function authHeadersOnly(request) {
  const token = request?.headers?.get?.('authorization')?.replace('Bearer ', '') || '';
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function nextFromAxios(res) {
  return NextResponse.json(res.data, { status: res.status });
}
