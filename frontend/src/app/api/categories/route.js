/**
 * GET /api/categories
 * Proxy → FastAPI /api/v1/categories
 */
import { fastapiClient, nextFromAxios } from '@/lib/fastapiServer';

export async function GET() {
  const res = await fastapiClient.get('/api/v1/categories');
  return nextFromAxios(res);
}
