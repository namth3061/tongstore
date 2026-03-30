'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  User, Package, Truck, ChevronRight,
  Loader2, PackageSearch, Save, Pencil, X, Check,
  CheckCircle,
} from 'lucide-react';
import StoreShell from '@/components/StoreShell';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/presentation/contexts/AuthContext';
import { useStoreContext } from '@/presentation/contexts/StoreShellProvider';

// ── Order helpers ──────────────────────────────────────────────────────────────
const STATUS_LABELS = {
  pending:    'Chờ xử lý',
  ordering:   'Đang đặt hàng',
  confirmed:  'Đã xác nhận',
  shipping:   'Đang giao',
  delivered:  'Đã giao',
  cancelled:  'Đã hủy',
};
const STATUS_COLORS = {
  pending:    'bg-yellow-50 text-yellow-700 border-yellow-200',
  ordering:   'bg-amber-50 text-amber-700 border-amber-200',
  confirmed:  'bg-blue-50 text-blue-700 border-blue-200',
  shipping:   'bg-indigo-50 text-indigo-700 border-indigo-200',
  delivered:  'bg-green-50 text-green-700 border-green-200',
  cancelled:  'bg-red-50 text-red-600 border-red-200',
};

// ── Sidebar nav items ──────────────────────────────────────────────────────────
const TABS = [
  { id: 'profile',   label: 'Thông tin cá nhân',  icon: User,    path: '/khach-hang' },
  { id: 'pending',   label: 'Đơn hàng đã đặt',    icon: Package, path: '/khach-hang/pending' },
  { id: 'shipping',  label: 'Đơn hàng đang giao', icon: Truck,   path: '/khach-hang/shipping' },
  { id: 'delivered', label: 'Đơn hàng đã mua',    icon: CheckCircle, path: '/khach-hang/delivered' },
];

// ── Profile tab ────────────────────────────────────────────────────────────────
function ProfileTab({ user }) {
  const [form, setForm] = useState({
    full_name: '',
    phone:     '',
    email:     '',
    province:  '',
    district:  '',
    ward:      '',
    street:    '',
  });
  const [editing, setEditing] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [msg,     setMsg]     = useState('');

  useEffect(() => {
    apiClient.getCustomerMe()
      .then((c) => {
        if (!c) return;
        setForm({
          full_name: c.full_name || c.fullName || '',
          phone:     c.phone     || '',
          email:     c.email     || '',
          province:  c.province  || c.city     || '',
          district:  c.district  || c.county   || '',
          ward:      c.ward     || '',
          street:    c.address   || c.street   || '',
        });
      })
      .catch(() => {});
  }, []);

  const set = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  const handleSave = async () => {
    setSaving(true);
    setMsg('');
    try {
      const res = await fetch('/api/customers/me', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiClient.getToken() ? apiClient.getToken() : ''}`,
        },
        body: JSON.stringify(form),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.detail || 'Lỗi khi lưu');
      setEditing(false);
      setMsg('Lưu thành công!');
      setTimeout(() => setMsg(''), 3000);
    } catch (e) {
      setMsg(e.message || 'Lưu thất bại');
    } finally {
      setSaving(false);
    }
  };

  const rowClass = 'flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 py-3 border-b border-gray-50 last:border-0';
  const labelClass = 'text-xs sm:text-sm text-gray-400 font-medium sm:w-32 flex-shrink-0 pt-0.5';
  const valueClass = 'text-sm text-gray-800 flex-1';

  return (
    <div>
      {/* Avatar strip */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-[#00ab56]/10 flex items-center justify-center">
            <User size={22} className="text-[#00ab56]" />
          </div>
          <div>
            <p className="font-bold text-gray-900">{user?.full_name || user?.name || 'Khách hàng'}</p>
            <p className="text-xs text-gray-400">{user?.phone || user?.email || '—'}</p>
          </div>
        </div>
        {!editing ? (
          <button
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
          >
            <Pencil size={12} /> Chỉnh sửa
          </button>
        ) : (
          <div className="flex items-center gap-2">
            <button
              onClick={() => { setEditing(false); setMsg(''); }}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-gray-200 text-gray-500 hover:bg-gray-50"
            >
              <X size={12} /> Hủy
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#00ab56] text-white hover:bg-[#008a45] disabled:opacity-60 transition-colors"
            >
              {saving ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
              Lưu
            </button>
          </div>
        )}
      </div>

      {msg && (
        <div className={`mb-4 px-4 py-2.5 rounded-xl text-sm font-medium border ${
          msg.includes('thành công')
            ? 'bg-green-50 border-green-200 text-green-700'
            : 'bg-red-50 border-red-200 text-red-600'
        }`}>{msg}</div>
      )}

      <div className="bg-gray-50/70 rounded-xl border border-gray-100 p-4 space-y-0">
        {[
          ['full_name', 'Họ và tên',      'text'],
          ['phone',     'Số điện thoại',   'tel'],
          ['email',     'Email',           'email'],
          ['street',    'Địa chỉ',         'text'],
          ['province',  'Tỉnh / Thành phố','text'],
          ['district',  'Quận / Huyện',    'text'],
          ['ward',      'Phường / Xã',     'text'],
        ].map(([key, label, type]) => (
          <div key={key} className={rowClass}>
            <span className={labelClass}>{label}</span>
            {editing ? (
              <input
                type={type}
                value={form[key]}
                onChange={(e) => set(key, e.target.value)}
                className="flex-1 px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#00ab56]/30 focus:border-[#00ab56] bg-white"
              />
            ) : (
              <span className={valueClass}>{form[key] || '—'}</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Orders tab (generic, filtered by statuses) ─────────────────────────────────
function OrdersTab({ title, statuses, emptyText }) {
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');

  useEffect(() => {
    setLoading(true);
    setError('');
    apiClient.getMyOrders({ page: 1, limit: 50 })
      .then((data) => {
        const all = data.data ?? data.orders ?? (Array.isArray(data) ? data : []);
        setOrders(all);
      })
      .catch((e) => setError(e.message || 'Không tải được đơn hàng.'))
      .finally(() => setLoading(false));
  }, []);

  const visible = statuses.length
    ? orders.filter((o) => statuses.includes(o.status))
    : orders;

  if (loading) {
    return (
      <div className="p-14 flex flex-col items-center gap-3">
        <Loader2 size={32} className="text-[#00ab56] animate-spin" />
        <p className="text-sm text-gray-400">Đang tải đơn hàng…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center text-sm text-red-500">{error}</div>
    );
  }

  if (visible.length === 0) {
    return (
      <div className="p-14 flex flex-col items-center gap-3 text-center">
        <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center">
          <PackageSearch size={28} className="text-gray-300" />
        </div>
        <p className="text-gray-400 font-medium">{emptyText}</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px]">
        <thead>
          <tr className="bg-gray-50/80">
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Mã đơn</th>
            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Ngày tạo</th>
            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Tổng tiền</th>
            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">Trạng thái</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {visible.map((order) => (
            <tr key={order.id} className="hover:bg-gray-50/60 transition-colors">
              <td className="px-4 py-4 text-sm font-bold text-[#00ab56]">
                #{String(order.id ?? '').slice(0, 8).toUpperCase()}
              </td>
              <td className="px-4 py-4 text-sm text-gray-500">
                {order.created_at ? new Date(order.created_at).toLocaleString('vi-VN') : '—'}
              </td>
              <td className="px-4 py-4 text-sm text-right font-bold text-gray-900 whitespace-nowrap">
                {order.total?.toLocaleString()} ₫
              </td>
              <td className="px-4 py-4 text-center">
                <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-xl border ${STATUS_COLORS[order.status] ?? 'bg-gray-50 text-gray-500'}`}>
                  {STATUS_LABELS[order.status] ?? order.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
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

  return (
    <StoreShell
      wrapperClassName="min-h-screen bg-[#f5f5fa]"
      headerProps={{
        cartCount, wishlistCount,
        onCartClick: openCart, onWishlistClick: openWishlist,
      }}
    >
      <main className="pt-[120px] sm:pt-[140px] pb-14 max-w-5xl mx-auto px-4 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Tài khoản của tôi</h1>
          <p className="text-sm text-gray-500 mt-1">Quản lý thông tin cá nhân &amp; đơn hàng</p>
        </div>

        <div className="flex flex-col md:flex-row gap-5">
          {/* Sidebar */}
          <aside className="md:w-56 flex-shrink-0">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden sticky top-[150px]">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = false; // single page – highlight all
                return (
                  <a
                    key={tab.id}
                    href={tab.path}
                    className={`flex items-center gap-3 px-4 py-3.5 text-sm font-medium border-b border-gray-50 last:border-0 transition-colors hover:bg-gray-50/70 ${
                      isActive
                        ? 'text-[#00ab56] bg-[#00ab56]/5'
                        : 'text-gray-600'
                    }`}
                  >
                    <Icon size={16} className="flex-shrink-0" />
                    <span className="flex-1">{tab.label}</span>
                    <ChevronRight size={14} className="text-gray-300 flex-shrink-0" />
                  </a>
                );
              })}
            </div>
          </aside>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
              {/* Tab headers */}
              <div className="flex border-b border-gray-100 overflow-x-auto">
                <a
                  href="/khach-hang"
                  className="flex items-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 border-[#00ab56] text-[#00ab56] whitespace-nowrap"
                >
                  <User size={14} /> Thông tin cá nhân
                </a>
                <a
                  href="/khach-hang/pending"
                  className="flex items-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 border-transparent text-gray-400 hover:text-gray-600 whitespace-nowrap"
                >
                  <Package size={14} /> Đã đặt hàng
                </a>
                <a
                  href="/khach-hang/shipping"
                  className="flex items-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 border-transparent text-gray-400 hover:text-gray-600 whitespace-nowrap"
                >
                  <Truck size={14} /> Đang giao
                </a>
                <a
                  href="/khach-hang/delivered"
                  className="flex items-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 border-transparent text-gray-400 hover:text-gray-600 whitespace-nowrap"
                >
                  <CheckCircle size={14} /> Đã mua
                </a>
              </div>

              {/* Body */}
              <div className="p-5 sm:p-6">
                <ProfileTab user={user} />
              </div>
            </div>
          </div>
        </div>
      </main>
    </StoreShell>
  );
}
