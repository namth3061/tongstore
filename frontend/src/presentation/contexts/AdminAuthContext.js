'use client';

import { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import {
  adminLogin, adminLogout, adminGetMe,
  adminGetToken, adminGetStoredUser, adminSetAuth, adminClearAuth,
} from '@/lib/adminApi';

/** @type {import('react').Context<AdminAuthContextValue>} */
const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [user,    setUser]    = useState(null);
  const [loading, setLoading] = useState(true);
  const [toast,   setToast]   = useState({ show: false, message: '', type: 'success' });
  const toastRef = useRef(null);

  // ── Hydrate from localStorage / validate session ───────────────────────────────
  useEffect(() => {
    let alive = true;

    const bootstrap = async () => {
      const token = adminGetToken();
      const stored = adminGetStoredUser();

      // Never trust local cache alone. Validate token with backend to avoid
      // login <-> admin redirect loops when token is expired.
      if (token) {
        // Optimistic UI while validating; auth state is finalized by /admin/me.
        if (stored && String(stored.role ?? '').toLowerCase() === 'admin' && alive) {
          setUser(stored);
        }
        try {
          const me = await adminGetMe();
          if (String(me?.role ?? '').toLowerCase() === 'admin') {
            adminSetAuth(token, me);
            if (alive) setUser(me);
          } else {
            adminClearAuth();
            if (alive) setUser(null);
          }
        } catch {
          adminClearAuth();
          if (alive) setUser(null);
        }
      }

      if (alive) setLoading(false);
    };

    bootstrap();
    return () => { alive = false; };
  }, []);

  // ── Toast helper ──────────────────────────────────────────────────────────────
  const showToast = useCallback((message, type = 'success') => {
    clearTimeout(toastRef.current);
    setToast({ show: true, message, type });
    toastRef.current = setTimeout(() => setToast({ show: false, message: '', type }), 3500);
  }, []);

  // ── Login ────────────────────────────────────────────────────────────────────
  const signIn = useCallback(async (email, password, recaptchaToken = null) => {
    try {
      const data = await adminLogin(email, password, recaptchaToken);

      // Validate admin role (case-insensitive, matching the bootstrap check)
      if (String(data.user?.role ?? '').toLowerCase() !== 'admin') {
        throw new Error('Bạn không có quyền truy cập trang quản trị.');
      }

      adminSetAuth(data.access_token, data.user);
      setUser(data.user);
      showToast('Đăng nhập quản trị thành công!', 'success');
      return data;
    } catch (err) {
      showToast(err.message || 'Đăng nhập thất bại.', 'error');
      throw err;
    }
  }, [showToast]);

  // ── Logout ───────────────────────────────────────────────────────────────────
  const signOut = useCallback(async () => {
    try { await adminLogout(); } catch { /* swallow expired token */ }
    adminClearAuth();
    setUser(null);
    showToast('Đã đăng xuất.', 'success');
  }, [showToast]);

  return (
    <AdminAuthContext.Provider value={{
      user,
      loading,
      signIn,
      signOut,
      showToast,
      isAuthenticated: !!user && user.role === 'admin',
      isAdmin: user?.role === 'admin',
    }}>
      {children}
      {/* Global toast */}
      {toast.show && (
        <div
          className={`fixed top-20 left-1/2 -translate-x-1/2 z-[9999] px-6 py-3 rounded-xl shadow-lg text-sm font-medium text-white transition-all duration-300 ${
            toast.type === 'success' ? 'bg-green-600' : 'bg-red-500'
          }`}
        >
          {toast.message}
        </div>
      )}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside <AdminAuthProvider>');
  return ctx;
}
