/** Proxy: /api/customers/forgot-password → FastAPI /api/v1/customers/forgot-password */
import { fastapiClient, jsonHeaders, nextFromAxios } from '@/lib/fastapiServer';

export async function POST(request) {
  const body = await request.json();
  const res = await fastapiClient.post('/api/v1/customers/forgot-password', body, {
    headers: jsonHeaders(request),
  });
  return nextFromAxios(res);
}
