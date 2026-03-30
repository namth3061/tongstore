'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { Loader2, PackageSearch } from 'lucide-react';
import { useRouter } from 'next/navigation';
import StoreShell from '@/components/StoreShell';
import { apiClient } from '@/lib/api';
import { useAuth } from '@/presentation/contexts/AuthContext';
import { useStoreContext } from '@/presentation/contexts/StoreShellProvider';

const STATUS_LABELS = {
  pending: 'Chờ xử lý',
  ordering: 'Đang đặt hàng',
  confirmed: 'Đã xác nhận',
  shipping: 'Đang giao',
  delivered: 'Đã giao',
  cancelled: 'Đã hủy',
};

const STATUS_COLORS = {
  pending: 'bg-yellow-50 text-yellow-700 border-yellow-200',
  ordering: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  shipping: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  delivered: 'bg-green-50 text-green-700 border-green-200',
  cancelled: 'bg-red-50 text-red-600 border-red-200',
};

export default function OrdersPage() {
  const router = useRouter();
  const { isAuthenticated, loading: authLoading } = useAuth();
  const { cartCount, wishlistCount, openCart, openWishlist } = useStoreContext();

  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    if (!authLoading && !isAuthenticated) router.push('/login');
  }, [authLoading, isAuthenticated, router]);

  useEffect(() => {
    if (!isAuthenticated) return;
    setLoading(true);
    setError('');
    apiClient.getMyOrders({ page: 1, limit: 50 })
      .then((data) => {
        const items = data.data ?? data.orders ?? (Array.isArray(data) ? data : []);
        setOrders(items);
      })
      .catch((e) => setError(e.message || 'Không tải được danh sách đơn hàng.'))
      .finally(() => setLoading(false));
  }, [isAuthenticated]);

  const visibleOrders = useMemo(() => {
    if (!statusFilter) return orders;
    return orders.filter((o) => o.status === statusFilter);
  }, [orders, statusFilter]);

  const handleCancel = async (order) => {
    if (!order?.id || order.status !== 'confirmed') return;
    if (!confirm('Bạn có chắc muốn hủy đơn hàng này?')) return;
    setUpdatingId(order.id);
    setError('');
    try {
      const updated = await apiClient.updateMyOrderStatus(order.id, 'cancelled');
      setOrders((prev) => prev.map((o) => (o.id === order.id ? { ...o, status: updated.status } : o)));
    } catch (e) {
      setError(e.message || 'Cập nhật trạng thái thất bại.');
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <StoreShell
      wrapperClassName="min-h-screen bg-[#f5f5fa]"
      headerProps={{
        cartCount,
        wishlistCount,
        onCartClick: openCart,
        onWishlistClick: openWishlist,
      }}
    >

      <main className="pt-[120px] sm:pt-[140px] pb-14 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="mb-5">
          <h1 className="text-2xl font-bold text-gray-900">Đơn hàng của tôi</h1>
          <p className="text-sm text-gray-500 mt-1">Theo dõi và cập nhật trạng thái đơn hàng</p>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          {['', 'pending', 'ordering', 'confirmed', 'shipping', 'delivered', 'cancelled'].map((st) => (
            <button
              key={st || 'all'}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                statusFilter === st
                  ? 'bg-[#00ab56] text-white border-[#00ab56]'
                  : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
              }`}
            >
              {st ? STATUS_LABELS[st] : 'Tất cả'}
            </button>
          ))}
        </div>

        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">{error}</div>
        )}

        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {loading || authLoading ? (
            <div className="p-14 flex flex-col items-center gap-3">
              <div className="w-10 h-10 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
              <p className="text-sm text-gray-400">Đang tải…</p>
            </div>
          ) : visibleOrders.length === 0 ? (
            <div className="p-14 flex flex-col items-center gap-3 text-center">
              <div className="w-16 h-16 rounded-2xl bg-gray-50 flex items-center justify-center">
                <PackageSearch size={28} className="text-gray-300" />
              </div>
              <p className="text-gray-400 font-medium">Bạn chưa có đơn hàng nào.</p>
              <Link href="/san-pham" className="text-sm text-[#00ab56] hover:text-[#008a45] font-semibold">
                Tiếp tục mua sắm
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px]">
                <thead>
                  <tr className="bg-gray-50/80">
                    <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Mã đơn</th>
                    <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Ngày tạo</th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Tổng tiền</th>
                    <th className="px-5 py-3.5 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">Trạng thái</th>
                    <th className="px-5 py-3.5 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {visibleOrders.map((order) => (
                    <tr key={order.id} className="hover:bg-gray-50/60 transition-colors">
                      <td className="px-5 py-4 text-sm font-bold text-[#00ab56]">#{String(order.id ?? '').slice(0, 8).toUpperCase()}</td>
                      <td className="px-5 py-4 text-sm text-gray-500">
                        {order.created_at ? new Date(order.created_at).toLocaleString('vi-VN') : '—'}
                      </td>
                      <td className="px-5 py-4 text-sm text-right font-bold text-gray-900 whitespace-nowrap">
                        {order.total?.toLocaleString()} ₫
                      </td>
                      <td className="px-5 py-4 text-center">
                        <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-xl border ${STATUS_COLORS[order.status] ?? 'bg-gray-50 text-gray-500'}`}>
                          {STATUS_LABELS[order.status] ?? order.status}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right">
                        {order.status === 'confirmed' || order.status === 'ordering' ? (
                          <button
                            onClick={() => handleCancel(order)}
                            disabled={updatingId === order.id}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold border border-red-200 text-red-600 hover:bg-red-50 disabled:opacity-60"
                          >
                            {updatingId === order.id && <Loader2 size={12} className="animate-spin" />} Hủy đơn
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
          )}
        </div>
      </main>

    </StoreShell>
  );
}
