/** Proxy: /api/customers/logout → FastAPI /api/v1/customers/logout */
import { fastapiClient, jsonHeaders, nextFromAxios } from '@/lib/fastapiServer';

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const res = await fastapiClient.post('/api/v1/customers/logout', body, {
    headers: jsonHeaders(request),
  });
  return nextFromAxios(res);
}
