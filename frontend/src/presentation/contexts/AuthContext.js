'use client';

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  getToken,
  getStoredUser,
  setAuth,
  clearAuth,
  isStorefrontCustomerUser,
  STOREFRONT_SESSION_EXPIRED_EVENT,
} from '@/lib/api';

/** @type {import('react').Context<AuthContextValue>} */
const AuthContext = createContext(null);

// ─── Internal helpers — customer feature (phone-based auth) ─────────────────────

async function customerLogin(phone, password) {
  const res = await fetch('/api/customers/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phone, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || `Lỗi ${res.status}`);
  return data; // { access_token, refresh_token, user }
}

async function customerRegister(fullName, phone, password) {
  const res = await fetch('/api/customers/register', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ full_name: fullName, phone, password }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.detail || `Lỗi ${res.status}`);
  return data; // { id, phone, full_name, role }
}

async function customerLogout(token) {
  if (!token) return;
  await fetch('/api/customers/logout', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
  }).catch(() => {/* swallow — token may be expired */});
}

/**
 * Build the Google OAuth URL for server-side redirect.
 * The redirect lands at FastAPI which then redirects to our frontend callback.
 */
export function getGoogleOAuthUrl() {
  const clientId   = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || '';
  const callback   = `${window.location.origin}/auth/google/callback`;
  const params = new URLSearchParams({
    client_id:     clientId,
    redirect_uri:  callback,
    response_type: 'code',
    scope:         'openid email profile',
    access_type:   'offline',
    prompt:        'consent',
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${params}`;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast,   setToast]   = useState({ show: false, message: '', type: 'success' });
  const toastRef  = useRef(null);

  // ── Hydrate from localStorage on mount ──────────────────────────────────────
  useEffect(() => {
    const stored = getStoredUser();
    const token  = getToken();
    // Ignore admin/staff objects in auth_user (legacy overlap with admin_auth_* migration).
    if (token && stored && isStorefrontCustomerUser(stored)) setUser(stored);
    setLoading(false);
  }, []);

  // ── Đồng bộ UI khi api.js xoá localStorage (401 Bearer trên cửa hàng) ─────────
  useEffect(() => {
    const onExpired = () => setUser(null);
    window.addEventListener(STOREFRONT_SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(STOREFRONT_SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  // ── Toast helper ─────────────────────────────────────────────────────────────
  const showToast = useCallback((message, type = 'success') => {
    clearTimeout(toastRef.current);
    setToast({ show: true, message, type });
    toastRef.current = setTimeout(() => setToast({ show: false, message: '', type }), 3500);
  }, []);

  // ── Login (phone + password — customer feature) ──────────────────────────────
  const signIn = useCallback(async (phone, password) => {
    const data = await customerLogin(phone, password);
    if (!isStorefrontCustomerUser(data.user)) {
      throw new Error('Tài khoản này không dùng để đăng nhập cửa hàng.');
    }
    setAuth(data.access_token, data.user);
    setUser(data.user);
    showToast('Đăng nhập thành công!', 'success');
    return data;
  }, [showToast]);

  // ── Register (name + phone + password — customer feature) ────────────────────
  const signUp = useCallback(async (fullName, phone, password) => {
    await customerRegister(fullName, phone, password);
    showToast('Đăng ký thành công! Vui lòng đăng nhập.', 'success');
  }, [showToast]);

  // ── Google OAuth ──────────────────────────────────────────────────────────────
  const signInGoogle = useCallback((oauthData) => {
    // oauthData = { access_token, refresh_token, user, is_new_user }
    if (!isStorefrontCustomerUser(oauthData.user)) {
      showToast('Tài khoản quản trị không đăng nhập cửa hàng tại đây.', 'error');
      return;
    }
    setAuth(oauthData.access_token, oauthData.user);
    setUser(oauthData.user);
    if (oauthData.is_new_user) {
      showToast('Chào mừng bạn đến với TongStore!', 'success');
    } else {
      showToast('Đăng nhập thành công!', 'success');
    }
  }, [showToast]);

  // ── Logout ────────────────────────────────────────────────────────────────────
  const signOut = useCallback(async () => {
    const token = getToken();
    await customerLogout(token);
    clearAuth();
    setUser(null);
    showToast('Đã đăng xuất.', 'success');
  }, [showToast]);

  return (
    <AuthContext.Provider value={{ user, loading, signIn, signUp, signInGoogle, signOut, isAuthenticated: !!user }}>
      {children}
      {toast.show && (
        <div
          className={`fixed top-20 left-1/2 -translate-x-1/2 z-[9999] px-6 py-3 rounded-xl shadow-lg text-sm font-medium text-white transition-all duration-300 ${
            toast.type === 'success' ? 'bg-green-600' : 'bg-red-500'
          }`}
        >
          {toast.message}
        </div>
      )}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}
