/** Proxy: /api/users/login → FastAPI /api/v1/customers/login */
import { fastapiClient, jsonHeaders, nextFromAxios } from '@/lib/fastapiServer';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const qs = searchParams.toString();
  const path = qs ? `/api/v1/customers/login?${qs}` : '/api/v1/customers/login';
  const res = await fastapiClient.get(path, { headers: jsonHeaders(request) });
  return nextFromAxios(res);
}

export async function POST(request) {
  const body = await request.json();
  const res = await fastapiClient.post('/api/v1/customers/login', body, {
    headers: jsonHeaders(request),
  });
  return nextFromAxios(res);
}
