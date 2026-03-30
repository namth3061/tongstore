/** Proxy: /api/customers/register → FastAPI /api/v1/customers/register */
import { fastapiClient, jsonHeaders, nextFromAxios } from '@/lib/fastapiServer';

export async function POST(request) {
  const body = await request.json();
  const res = await fastapiClient.post('/api/v1/customers/register', body, {
    headers: jsonHeaders(request),
  });
  return nextFromAxios(res);
}
