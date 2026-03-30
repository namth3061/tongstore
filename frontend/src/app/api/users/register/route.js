/** Proxy: /api/users/register → FastAPI /api/v1/customers/register */
import { fastapiClient, jsonHeaders, nextFromAxios } from '@/lib/fastapiServer';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const qs = searchParams.toString();
  const path = qs ? `/api/v1/customers/register?${qs}` : '/api/v1/customers/register';
  const res = await fastapiClient.get(path, { headers: jsonHeaders(request) });
  return nextFromAxios(res);
}

export async function POST(request) {
  const body = await request.json();
  const res = await fastapiClient.post('/api/v1/customers/register', body, {
    headers: jsonHeaders(request),
  });
  return nextFromAxios(res);
}
