/** Proxy: /api/superai/track?phone= → FastAPI public SuperAI order tracking (no auth). */
import { fastapiClient, nextFromAxios, nextOnProxyError } from '@/lib/fastapiServer';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const phone = searchParams.get('phone') || '';
  try {
    const res = await fastapiClient.get(
      `/api/v1/superai/track?phone=${encodeURIComponent(phone)}`,
    );
    return nextFromAxios(res);
  } catch (err) {
    return nextOnProxyError(err);
  }
}
