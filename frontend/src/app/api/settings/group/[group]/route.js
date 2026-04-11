/** Proxy: /api/settings/group/[group] */
import { NextResponse } from 'next/server';
import { fastapiClient, nextFromAxios, nextOnProxyError } from '@/lib/fastapiServer';

export async function GET(_request, { params }) {
  try {
    const { group } = await params;
    if (!group) {
      return NextResponse.json({ detail: 'Group is required.' }, { status: 400 });
    }
    const res = await fastapiClient.get(`/api/v1/settings/group/${group}`, {
      headers: { 'Content-Type': 'application/json' },
    });
    return nextFromAxios(res);
  } catch (error) {
    if (error?.response) {
      return NextResponse.json(error.response.data, { status: error.response.status });
    }
    return nextOnProxyError(error);
  }
}
