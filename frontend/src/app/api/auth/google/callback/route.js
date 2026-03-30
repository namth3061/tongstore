/**
 * GET /api/auth/google/callback?code=...
 *
 * Google redirects here after the user authorizes TongStore.
 * We exchange the code server-side and redirect to the frontend callback
 * page with tokens in the URL fragment (#access_token=...#refresh_token=...).
 * The fragment is never sent to the server, keeping tokens off the wire.
 *
 * Google flow (initiated from AuthPage):
 *   GET https://accounts.google.com/.../auth?
 *     client_id=...&
 *     redirect_uri=http://localhost:8000/api/v1/customers/auth/google/callback&
 *     response_type=code&
 *     scope=openid%20email%20profile&
 *     access_type=offline
 *
 * Google redirects:
 *   GET http://localhost:8000/api/v1/customers/auth/google/callback?code=...&scope=...
 *
 * We redirect:
 *   GET http://localhost:3000/auth/google/callback
 *     ?code=...              ← Google code (for frontend to exchange)
 *     &redirect_uri=...      ← echo back so frontend knows where to call
 */
import { NextResponse } from 'next/server';

const FRONTEND_CALLBACK = `${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}/auth/google/callback`;

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get('code');
  const error = searchParams.get('error');

  if (error) {
    // Google returned an error — redirect to login page with error
    return NextResponse.redirect(
      new URL(`/login?google_error=${encodeURIComponent(error)}`, process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000')
    );
  }

  if (!code) {
    return NextResponse.redirect(
      new URL('/login?google_error=no_code', process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000')
    );
  }

  // Redirect to the frontend callback page with the Google code
  // The frontend page will call /api/auth/google to exchange for tokens.
  const callbackUrl = new URL(FRONTEND_CALLBACK);
  callbackUrl.searchParams.set('code', code);

  return NextResponse.redirect(callbackUrl);
}
