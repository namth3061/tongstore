/**
 * GET /api/slides
 * Proxy → FastAPI /api/v1/slides
 */
import { fastapiClient, nextFromAxios } from '@/lib/fastapiServer';

export async function GET() {
  const res = await fastapiClient.get('/api/v1/slides');
  return nextFromAxios(res);
}
