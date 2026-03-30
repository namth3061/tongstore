/** Proxy: /api/customers/login → FastAPI /api/v1/customers/login */
import { fastapiClient, jsonHeaders, nextFromAxios } from '@/lib/fastapiServer';

export async function POST(request) {
  const body = await request.json();
  const res = await fastapiClient.post('/api/v1/customers/login', body, {
    headers: jsonHeaders(request),
  });
  return nextFromAxios(res);
}
