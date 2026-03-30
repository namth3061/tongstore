/** Proxy: /api/orders/me → FastAPI /api/v1/orders/me */
import { fastapiClient, jsonHeaders, nextFromAxios } from '@/lib/fastapiServer';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const qs = searchParams.toString();
  const path = qs ? `/api/v1/orders/me?${qs}` : '/api/v1/orders/me';
  const res = await fastapiClient.get(path, { headers: jsonHeaders(request) });
  return nextFromAxios(res);
}
