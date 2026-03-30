/** Proxy: /api/customers/me → FastAPI /api/v1/customers/me */
import { fastapiClient, jsonHeaders, nextFromAxios } from '@/lib/fastapiServer';

export async function GET(request) {
  const res = await fastapiClient.get('/api/v1/customers/me', {
    headers: jsonHeaders(request),
  });
  return nextFromAxios(res);
}

export async function PUT(request) {
  const body = await request.json();
  const res = await fastapiClient.put('/api/v1/customers/me', body, {
    headers: jsonHeaders(request),
  });
  return nextFromAxios(res);
}
