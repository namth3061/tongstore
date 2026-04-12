'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Swal from 'sweetalert2';
import 'sweetalert2/dist/sweetalert2.min.css';
import { Loader2, PackageSearch, X } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { ORDER_PLACED_SESSION_KEY } from '@/lib/orderPlacedFlag';
import { useAuth } from '@/presentation/contexts/AuthContext';
import { useStoreContext } from '@/presentation/contexts/StoreShellProvider';
import KhachHangAccountShell from '@/app/khach-hang/KhachHangAccountShell';

// ── Order helpers ──────────────────────────────────────────────────────────────
const STATUS_LABELS = {
  pending:    'Chờ xử lý',
  ordering:   'Đang đặt hàng',
  confirmed:  'Đã xác nhận',
  shipping:   'Đang giao',
  delivered:  'Đã giao',
  cancelled:  'Đã hủy',
};
const ORDER_PLACED_FLAG = 'tongstore_order_placed';

const STATUS_COLORS = {
  pending:    'bg-yellow-50 text-yellow-700 border-yellow-200',
  ordering:   'bg-amber-50 text-amber-700 border-amber-200',
  confirmed:  'bg-blue-50 text-blue-700 border-blue-200',
  shipping:   'bg-indigo-50 text-indigo-700 border-indigo-200',
  delivered:  'bg-green-50 text-green-700 border-green-200',
  cancelled:  'bg-red-50 text-red-600 border-red-200',
};
// ── Orders tab ─────────────────────────────────────────────────────────────────
function OrdersTab({ statuses, emptyText }) {
  const { isAuthenticated, loading: authLoading } = useAuth();
  const [orders,  setOrders]  = useState([]);
  const [loading, setLoading] = useState(true);
  const [error,   setError]   = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    if (authLoading || !isAuthenticated) return;
    let cancelled = false;
    setLoading(true);
    setError('');
    apiClient
      .getMyOrders({ page: 1, limit: 50 })
      .then((data) => {
        if (cancelled) return;
        const all = data.data ?? data.orders ?? (Array.isArray(data) ? data : []);
        setOrders(all);
      })
      .catch((e) => {
        if (!cancelled) setError(e.message || 'Không tải được đơn hàng.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated]);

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
      <div className="py-16 flex flex-col items-center gap-4">
        <Loader2 size={36} className="text-[#00ab56] animate-spin" aria-hidden />
        <p className="text-sm text-gray-500">Đang tải đơn hàng…</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-100 bg-red-50/50 px-4 py-4 text-center text-sm text-red-700">
        {error}
      </div>
    );
  }

  if (visible.length === 0) {
    return (
      <div className="py-14 flex flex-col items-center gap-4 text-center px-4">
        <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center ring-1 ring-gray-100">
          <PackageSearch size={32} className="text-gray-300" aria-hidden />
        </div>
        <p className="text-gray-500 font-medium max-w-xs leading-relaxed">{emptyText}</p>
      </div>
    );
  }

  return (
    <div className="w-full overflow-x-auto rounded-2xl border border-gray-100 -mx-1 max-w-full">
      <table className="w-full min-w-[640px] text-left">
        <thead>
          <tr className="bg-gray-50/90 border-b border-gray-100">
            <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Mã đơn</th>
            <th className="px-4 py-3.5 text-xs font-bold text-gray-500 uppercase tracking-wider">Ngày tạo</th>
            <th className="px-4 py-3.5 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Tổng tiền</th>
            <th className="px-4 py-3.5 text-center text-xs font-bold text-gray-500 uppercase tracking-wider">Trạng thái</th>
            <th className="px-4 py-3.5 text-right text-xs font-bold text-gray-500 uppercase tracking-wider">Thao tác</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50 bg-white">
          {visible.map((order) => (
            <tr key={order.id} className="hover:bg-[#00ab56]/[0.03] transition-colors">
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

  useEffect(() => {
    if (typeof window === 'undefined') return;
    if (sessionStorage.getItem(ORDER_PLACED_SESSION_KEY) !== '1') return;
    sessionStorage.removeItem(ORDER_PLACED_SESSION_KEY);
    Swal.fire({
      icon: 'success',
      title: 'Đặt hàng thành công!',
      text: 'Đơn của bạn đã được ghi nhận. Cảm ơn bạn đã mua sắm tại TongStore.',
      confirmButtonText: 'Đóng',
      confirmButtonColor: '#00ab56',
    });
  }, []);

  return (
    <KhachHangAccountShell
      activeId="pending"
      title="Đơn hàng đã đặt"
      subtitle="Đơn đang chờ xử lý, đang đặt hàng hoặc đã được cửa hàng xác nhận."
      cartCount={cartCount}
      wishlistCount={wishlistCount}
      openCart={openCart}
      openWishlist={openWishlist}
    >
      <OrdersTab statuses={['pending', 'ordering', 'confirmed']} emptyText="Không có đơn hàng nào đã đặt." />
    </KhachHangAccountShell>
  );
}
