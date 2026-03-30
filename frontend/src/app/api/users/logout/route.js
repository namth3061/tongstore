/** Proxy: /api/users/logout → FastAPI /api/v1/customers/logout */
import { fastapiClient, jsonHeaders, nextFromAxios } from '@/lib/fastapiServer';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const qs = searchParams.toString();
  const path = qs ? `/api/v1/customers/logout?${qs}` : '/api/v1/customers/logout';
  const res = await fastapiClient.get(path, { headers: jsonHeaders(request) });
  return nextFromAxios(res);
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const res = await fastapiClient.post('/api/v1/customers/logout', body, {
    headers: jsonHeaders(request),
  });
  return nextFromAxios(res);
}
