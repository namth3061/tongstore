'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { User, Package, Truck, ChevronRight, Loader2, PackageSearch, CheckCircle, X } from 'lucide-react';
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
const TABS = [
  { id: 'profile',   label: 'Thông tin cá nhân',  icon: User,        path: '/khach-hang' },
  { id: 'pending',   label: 'Đơn hàng đã đặt',   icon: Package,     path: '/khach-hang/pending' },
  { id: 'shipping',  label: 'Đơn hàng đang giao', icon: Truck,       path: '/khach-hang/shipping' },
  { id: 'delivered', label: 'Đơn hàng đã mua',    icon: CheckCircle, path: '/khach-hang/delivered' },
];

// ── Orders tab ─────────────────────────────────────────────────────────────────
function OrdersTab({ statuses, emptyText }) {
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [updatingId, setUpdatingId] = useState(null);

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

  const handleCancel = async (order) => {
    if (!order?.id) return;
    if (!confirm('Bạn có chắc muốn hủy đơn hàng này?')) return;
    setUpdatingId(order.id);
    setError('');
    try {
      const updated = await apiClient.updateMyOrderStatus(order.id, 'cancelled');
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: updated.status } : o)));
    } catch (e) {
      setError(e.message || 'Hủy đơn thất bại.');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-14 flex flex-col items-center gap-3">
        <Loader2 size={32} className="text-[#00ab56] animate-spin" />
        <p className="text-sm text-gray-400">Đang tải đơn hàng…</p>
      </div>
    );
  }

  if (error) {
    return <div className="p-6 text-center text-sm text-red-500">{error}</div>;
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
            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Thao tác</th>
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
              <td className="px-4 py-4 text-right">
                {['pending', 'ordering', 'confirmed'].includes(order.status) ? (
                  <button
                    onClick={() => handleCancel(order)}
                    disabled={updatingId === order.id}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-60 transition-colors"
                  >
                    {updatingId === order.id ? <Loader2 size={12} className="animate-spin" /> : <X size={12} />}
                    Hủy đơn
                  </button>
                ) : (
                  <span className="text-xs text-gray-300">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ── Page ───────────────────────────────────────────────────────────────────────
export default function PendingPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { cartCount, wishlistCount, openCart, openWishlist } = useStoreContext();

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/login');
  }, [authLoading, isAuthenticated, router]);

  return (
    <StoreShell
      wrapperClassName="min-h-screen bg-[#f5f5fa]"
      headerProps={{ cartCount, wishlistCount, onCartClick: openCart, onWishlistClick: openWishlist }}
    >
      <main className="pt-[120px] sm:pt-[140px] pb-14 max-w-5xl mx-auto px-4 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Đơn hàng đã đặt</h1>
          <p className="text-sm text-gray-500 mt-1">Các đơn hàng đang chờ xử lý hoặc đã xác nhận</p>
        </div>

        <div className="flex flex-col md:flex-row gap-5">
          {/* Sidebar */}
          <aside className="md:w-56 flex-shrink-0">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden sticky top-[150px]">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                const isActive = tab.id === 'pending';
                return (
                  <a
                    key={tab.id}
                    href={tab.path}
                    className={`flex items-center gap-3 px-4 py-3.5 text-sm font-medium border-b border-gray-50 last:border-0 transition-colors hover:bg-gray-50/70 ${
                      isActive ? 'text-[#00ab56] bg-[#00ab56]/5' : 'text-gray-600'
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
              <div className="flex border-b border-gray-100 overflow-x-auto">
                <a href="/khach-hang" className="flex items-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 border-transparent text-gray-400 hover:text-gray-600 whitespace-nowrap">
                  <User size={14} /> Thông tin cá nhân
                </a>
                <a href="/khach-hang/pending" className="flex items-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 border-[#00ab56] text-[#00ab56] whitespace-nowrap">
                  <Package size={14} /> Đã đặt hàng
                </a>
                <a href="/khach-hang/shipping" className="flex items-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 border-transparent text-gray-400 hover:text-gray-600 whitespace-nowrap">
                  <Truck size={14} /> Đang giao
                </a>
                <a href="/khach-hang/delivered" className="flex items-center gap-2 px-5 py-3.5 text-sm font-semibold border-b-2 border-transparent text-gray-400 hover:text-gray-600 whitespace-nowrap">
                  <CheckCircle size={14} /> Đã mua
                </a>
              </div>
              <div className="p-5 sm:p-6">
                <OrdersTab statuses={['pending', 'ordering', 'confirmed']} emptyText="Không có đơn hàng nào đã đặt." />
              </div>
            </div>
          </div>
        </div>
      </main>
    </StoreShell>
  );
}
