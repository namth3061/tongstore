/** Proxy: /api/admin/uploads/media */
import { fastapiClient, authHeadersOnly, nextFromAxios } from '@/lib/fastapiServer';

export async function POST(request) {
  const formData = await request.formData();
  const res = await fastapiClient.post('/api/v1/admin/uploads/media', formData, {
    headers: authHeadersOnly(request),
  });
  return nextFromAxios(res);
}
