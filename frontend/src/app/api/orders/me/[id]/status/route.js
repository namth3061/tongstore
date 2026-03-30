/** Proxy: /api/orders/me/{id}/status → FastAPI /api/v1/orders/me/{id}/status */
import { fastapiClient, jsonHeaders, nextFromAxios } from '@/lib/fastapiServer';

export async function PATCH(request, { params }) {
  const body = await request.json();
  const { id } = await params;
  const res = await fastapiClient.patch(`/api/v1/orders/me/${id}/status`, body, {
    headers: jsonHeaders(request),
  });
  return nextFromAxios(res);
}
