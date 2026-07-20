'use client';

/**
 * /auth/google/callback
 *
 * Handles the OAuth redirect from Google.
 * - Reads ?code=... from URL
 * - Calls POST /api/auth/google to exchange for TongStore tokens
 * - On success: stores tokens, redirects to /
 * - On error: redirects to /login with error message
 */
import { Suspense, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth, GOOGLE_OAUTH_STATE_KEY } from '@/presentation/contexts/AuthContext';

async function exchangeGoogleCode(code) {
  const res = await fetch('/api/auth/google', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      code,
      redirect_uri: `${window.location.origin}/auth/google/callback`,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const msg = data?.detail || 'Google OAuth failed';
    throw new Error(msg);
  }
  return data; // { access_token, refresh_token, user, is_new_user }
}

function CallbackFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50">
      <div className="text-center space-y-4">
        <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-gray-500 text-sm font-medium">
          Đang tải…
        </p>
      </div>
    </div>
  );
}

function GoogleCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { signInGoogle } = useAuth();
  const exchanged = useRef(false);

  useEffect(() => {
    if (exchanged.current) return;
    exchanged.current = true;

    const code = searchParams.get('code');
    const error = searchParams.get('google_error');

    if (error) {
      router.replace(`/login?google_error=${encodeURIComponent(error)}`);
      return;
    }

    if (!code) {
      router.replace('/login?google_error=no_code');
      return;
    }

    // CSRF: the returned state must match the nonce we stored at initiation.
    // Reject (and consume the nonce) otherwise — blocks forged/replayed callbacks.
    const returnedState = searchParams.get('state');
    let storedState = null;
    try {
      storedState = sessionStorage.getItem(GOOGLE_OAUTH_STATE_KEY);
      sessionStorage.removeItem(GOOGLE_OAUTH_STATE_KEY);
    } catch { /* ignore */ }
    if (!returnedState || !storedState || returnedState !== storedState) {
      router.replace('/login?google_error=invalid_state');
      return;
    }

    exchangeGoogleCode(code)
      .then((data) => {
        signInGoogle(data);
        const returnUrl = sessionStorage.getItem('returnUrl') || '/';
        sessionStorage.removeItem('returnUrl');
        router.replace(returnUrl);
      })
      .catch((err) => {
        console.error('[Google OAuth]', err.message);
        router.replace(`/login?google_error=${encodeURIComponent(err.message)}`);
      });
  }, [searchParams, router, signInGoogle]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-neutral-50">
      <div className="text-center space-y-4">
        <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-gray-500 text-sm font-medium">
          Đang đăng nhập với Google…
        </p>
      </div>
    </div>
  );
}

export default function GoogleCallbackPage() {
  return (
    <Suspense fallback={<CallbackFallback />}>
      <GoogleCallbackContent />
    </Suspense>
  );
}
