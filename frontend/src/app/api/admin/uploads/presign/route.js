/** Proxy: /api/admin/uploads/presign — JSON only; file bytes never pass through Next.js. */
import { fastapiClient, jsonHeaders, nextFromAxios, nextOnProxyError } from '@/lib/fastapiServer';

export async function POST(request) {
  try {
    const body = await request.json();
    const res = await fastapiClient.post('/api/v1/admin/uploads/presign', body, {
      headers: jsonHeaders(request),
    });
    return nextFromAxios(res);
  } catch (error) {
    return nextOnProxyError(error);
  }
}
