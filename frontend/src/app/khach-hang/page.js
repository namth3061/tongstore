'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  User,
  Loader2,
  Pencil,
  X,
  Check,
} from 'lucide-react';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/presentation/contexts/AuthContext';
import { useStoreContext } from '@/presentation/contexts/StoreShellProvider';
import KhachHangAccountShell from '@/app/khach-hang/KhachHangAccountShell';

function initialsFromName(name) {
  const s = String(name || '').trim();
  if (!s) return 'K';
  const parts = s.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return s.slice(0, 2).toUpperCase();
}

// ── Profile ────────────────────────────────────────────────────────────────────
function ProfileTab({ user }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    email: '',
    province: '',
    district: '',
    ward: '',
    street: '',
  });
  const [profileLoading, setProfileLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    let alive = true;
    setProfileLoading(true);
    apiClient
      .getCustomerMe()
      .then((c) => {
        if (!alive || !c) return;
        setForm({
          full_name: c.full_name || c.fullName || '',
          phone: c.phone || '',
          email: c.email || '',
          province: c.province || c.city || '',
          district: c.district || c.county || '',
          ward: c.ward || '',
          street: c.address || c.street || '',
        });
      })
      .catch(() => {})
      .finally(() => {
        if (alive) setProfileLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [authLoading, isAuthenticated]);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const displayName = useMemo(
    () => form.full_name || user?.full_name || user?.name || 'Khách hàng',
    [form.full_name, user?.full_name, user?.name],
  );

  const handleSave = async () => {
    setSaving(true);
    setMsg('');
    try {
      const token = apiClient.getToken();
      const res = await fetch('/api/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Lỗi khi lưu');
      setEditing(false);
      setMsg('Lưu thành công!');
      setTimeout(() => setMsg(''), 3500);
    } catch (e) {
      setMsg(e.message || 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full min-w-0 px-3.5 py-2.5 sm:py-3 text-sm sm:text-[15px] border border-gray-200 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-[#00ab56]/25 focus:border-[#00ab56] transition-shadow';

  const Field = ({ k, label, type = 'text' }) => (
    <div className="space-y-1.5">
      <label htmlFor={`kh-${k}`} className="text-xs font-semibold text-gray-500 uppercase tracking-wide">
        {label}
      </label>
      {editing ? (
        <input
          id={`kh-${k}`}
          type={type}
          value={form[k]}
          onChange={(e) => set(k, e.target.value)}
          className={inputClass}
          autoComplete="off"
        />
      ) : (
        <p className="text-sm sm:text-[15px] text-gray-900 min-h-[44px] sm:min-h-[48px] px-3 py-2.5 border border-transparent rounded-xl bg-gray-50/50 break-words">
          {form[k] ? <span>{form[k]}</span> : <span className="text-gray-400">Chưa có</span>}
        </p>
      )}
    </div>
  );

  if (profileLoading) {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4">
        <Loader2 size={36} className="text-[#00ab56] animate-spin" aria-hidden />
        <p className="text-sm text-gray-500">Đang tải thông tin…</p>
      </div>
    );
  }

  return (
    <div className="space-y-8 lg:space-y-10">
      {/* Hero card */}
      <div className="flex flex-col sm:flex-row sm:items-center lg:items-center gap-4 sm:gap-6 p-4 sm:p-6 lg:p-7 rounded-2xl lg:rounded-3xl bg-gradient-to-br from-[#00ab56]/[0.07] via-white to-gray-50/80 border border-gray-100">
        <div
          className="flex h-16 w-16 sm:h-[72px] sm:w-[72px] lg:h-20 lg:w-20 shrink-0 items-center justify-center rounded-2xl bg-[#00ab56] text-xl sm:text-2xl lg:text-3xl font-bold text-white shadow-lg shadow-[#00ab56]/25"
          aria-hidden
        >
          {initialsFromName(displayName)}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 break-words">{displayName}</h2>
          <p className="text-sm sm:text-[15px] text-gray-500 mt-1 sm:mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="break-all">{form.phone || user?.phone || '—'}</span>
            {(form.email || user?.email) ? (
              <>
                <span className="text-gray-300 hidden sm:inline" aria-hidden>·</span>
                <span className="break-all">{form.email || user?.email}</span>
              </>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0 w-full sm:w-auto sm:ml-auto">
          {!editing ? (
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 hover:border-gray-300 transition-colors w-full sm:w-auto"
            >
              <Pencil size={16} aria-hidden />
              Chỉnh sửa
            </button>
          ) : (
            <div className="flex gap-2 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => {
                  setEditing(false);
                  setMsg('');
                }}
                className="inline-flex flex-1 sm:flex-none items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50"
              >
                <X size={16} aria-hidden />
                Hủy
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={saving}
                className="inline-flex flex-1 sm:flex-none items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold bg-[#00ab56] text-white hover:bg-[#008a45] disabled:opacity-60 transition-colors shadow-md shadow-[#00ab56]/20"
              >
                {saving ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Check size={16} aria-hidden />}
                Lưu
              </button>
            </div>
          )}
        </div>
      </div>

      {msg ? (
        <div
          role="status"
          className={`px-4 py-3 rounded-xl text-sm font-medium border ${
            msg.includes('thành công')
              ? 'bg-green-50 border-green-200 text-green-800'
              : 'bg-red-50 border-red-200 text-red-700'
          }`}
        >
          {msg}
        </div>
      ) : null}

      <section className="space-y-4 lg:space-y-5">
        <div className="flex items-center gap-2">
          <User size={18} className="text-[#00ab56] shrink-0" aria-hidden />
          <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide">Liên hệ</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
          <Field k="full_name" label="Họ và tên" />
          <Field k="phone" label="Số điện thoại" type="tel" />
          <Field k="email" label="Email" type="email" />
        </div>
      </section>

      <section className="space-y-4 lg:space-y-5 pt-4 border-t border-gray-100">
        <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wide">Địa chỉ giao hàng</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 lg:gap-6">
          <div className="sm:col-span-2 lg:col-span-4">
            <Field k="street" label="Địa chỉ (số nhà, đường)" />
          </div>
          <Field k="province" label="Tỉnh / Thành phố" />
          <Field k="district" label="Quận / Huyện" />
          <Field k="ward" label="Phường / Xã" />
        </div>
      </section>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────
export default function CustomerPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading, user } = useAuth();
  const { cartCount, wishlistCount, openCart, openWishlist } = useStoreContext();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/login');
  }, [authLoading, isAuthenticated, router]);

  const title = user?.full_name ? `Xin chào, ${user.full_name}` : 'Tài khoản của tôi';

  return (
    <KhachHangAccountShell
      activeId="profile"
      title={title}
      subtitle="Cập nhật thông tin và theo dõi đơn hàng tại một nơi."
      cartCount={cartCount}
      wishlistCount={wishlistCount}
      openCart={openCart}
      openWishlist={openWishlist}
    >
      <ProfileTab user={user} />
    </KhachHangAccountShell>
  );
}
