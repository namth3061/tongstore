/**
 * Storefront BFF: /api/me → FastAPI /api/v1/me (alias of /api/v1/customers/me)
 */
import { fastapiClient, jsonHeaders, nextFromAxios } from '@/lib/fastapiServer';

export async function GET(request) {
  const res = await fastapiClient.get('/api/v1/me', {
    headers: jsonHeaders(request),
  });
  return nextFromAxios(res);
}

export async function PUT(request) {
  const body = await request.json();
  const res = await fastapiClient.put('/api/v1/me', body, {
    headers: jsonHeaders(request),
  });
  return nextFromAxios(res);
}
