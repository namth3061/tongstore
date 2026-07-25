/**
 * Proxy: POST /api/superai/webhook?secret=… → FastAPI /api/v1/superai/webhook
 * Đây là URL công khai SuperAI POST cập nhật đơn về (tongsport.com chạy Next,
 * nên phải qua proxy này để tới FastAPI). Giữ nguyên query (?secret=) + body.
 */
import axios from 'axios';
import { NextResponse } from 'next/server';

const FASTAPI = process.env.FASTAPI_URL || 'http://localhost:8000';

// SuperAI ping GET để verify URL khi đăng ký → phải trả 200.
export async function GET() {
  return NextResponse.json({ success: true }, { status: 200 });
}

export async function POST(request) {
  const { search } = new URL(request.url);
  const body = await request.json().catch(() => ({}));
  const res = await axios.post(`${FASTAPI}/api/v1/superai/webhook${search}`, body, {
    headers: { 'Content-Type': 'application/json' },
    validateStatus: () => true,
  });
  return NextResponse.json(res.data, { status: res.status });
}
