'use client';

import { useState, useEffect, useCallback } from 'react';
import { Eye, Trash2, Loader2, ShoppingCart, Plus, Edit2, Package, RefreshCw } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { adminApi } from '@/lib/adminApi';

const UNDELETABLE_STATUSES = new Set(['shipping', 'delivered']);

const STATUS_COLORS = {
  pending:   'bg-yellow-50 text-yellow-700 border-yellow-200',
  ordering: 'bg-amber-50 text-amber-700 border-amber-200',
  confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  shipping:  'bg-indigo-50 text-indigo-700 border-indigo-200',
  delivered: 'bg-green-50 text-green-700 border-green-200',
  cancelled: 'bg-red-50 text-red-600 border-red-200',
};
const STATUS_LABELS = {
  pending: 'Chờ xử lý', confirmed: 'Đã xác nhận',
  ordering: 'Đang đặt hàng',
  shipping: 'Đang giao', delivered: 'Đã giao', cancelled: 'Đã hủy',
};

function getNextStatuses(current) {
  if (current === 'pending') return ['ordering', 'confirmed', 'cancelled'];
  if (current === 'ordering') return ['confirmed', 'cancelled'];
  if (current === 'confirmed') return ['shipping', 'cancelled'];
  if (current === 'shipping') return ['delivered', 'cancelled'];
  return [];
}

function DeleteModal({ open, onClose, onDeleted, order }) {
  const [loading, setLoading] = useState(false);
  const [error,  setError]    = useState('');

  useEffect(() => { if (open) { setError(''); setLoading(false); } }, [open]);

  const handleDelete = async () => {
    setLoading(true); setError('');
    try { await adminApi.deleteOrder(order.id); onDeleted(); onClose(); }
    catch (err) { setError(err.message || 'Xóa thất bại.'); }
    finally { setLoading(false); }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
        <div className="p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4">
            <Trash2 size={24} className="text-red-500" />
          </div>
          <h3 className="font-bold text-gray-900 text-lg mb-1">Xóa đơn hàng?</h3>
          <p className="text-sm text-gray-400">
            Đơn <strong className="text-gray-600">#{String(order?.id ?? '').slice(0, 8).toUpperCase()}</strong> sẽ bị xóa vĩnh viễn.
          </p>
          {error && <div className="mt-3 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm text-left">{error}</div>}
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50">Hủy</button>
          <button onClick={handleDelete} disabled={loading}
            className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-sm font-bold hover:bg-red-600 disabled:opacity-60 flex items-center justify-center gap-2">
            {loading && <Loader2 size={14} className="animate-spin" />}Xóa
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminOrdersPage() {
  const router = useRouter();
  const [orders,      setOrders]     = useState([]);
  const [total,       setTotal]      = useState(0);
  const [loading,     setLoading]    = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [updatingId, setUpdatingId] = useState(null);
  const [syncingId, setSyncingId] = useState(null);
  const [deleteModal, setDeleteModal] = useState({ open: false, order: null });

  const handleSyncSuperAi = async (order) => {
    setSyncingId(order.id);
    try {
      const updated = await adminApi.syncOrderSuperAi(order.id);
      setOrders(prev => prev.map(o => (o.id === order.id ? { ...o, ...updated } : o)));
    } catch {
      // silent to preserve existing UX style
    } finally {
      setSyncingId(null);
    }
  };

  const handleStatusChange = async (order, newStatus) => {
    if (!newStatus || newStatus === order.status) return;
    setUpdatingId(order.id);
    try {
      const updated = await adminApi.updateOrderStatus(order.id, newStatus);
      setOrders(prev => prev.map(o => (o.id === order.id ? { ...o, status: updated.status } : o)));
    } catch {
      // silent to preserve existing UX style
    } finally {
      setUpdatingId(null);
    }
  };

  const fetchOrders = useCallback(async () => {
    try {
      const data = await adminApi.getOrders({ status: statusFilter || undefined });
      const items = data.orders ?? data.data ?? (Array.isArray(data) ? data : []);
      setOrders(items);
      setTotal(data.total ?? items.length);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [statusFilter]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  const statuses = ['', 'pending', 'ordering', 'confirmed', 'shipping', 'delivered', 'cancelled'];

  return (
    <div className="max-w-9xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Đơn hàng</h1>
          <p className="text-gray-400 text-sm mt-0.5">{total} đơn hàng</p>
        </div>
        <button
          onClick={() => router.push('/admin/orders/new')}
          className="flex items-center gap-2 px-4 py-2.5 bg-[#00ab56] hover:bg-[#009046] text-white rounded-xl text-sm font-bold shadow-sm transition-colors"
        >
          <Plus size={16} />
          Tạo đơn hàng
        </button>
      </div>

      {/* Status filter pills */}
      <div className="flex flex-wrap gap-2">
        {statuses.map(s => (
          <button key={s} onClick={() => setStatusFilter(s)}
            className={`px-4 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
              statusFilter === s
                ? 'bg-[#00ab56] text-white border-[#00ab56] shadow-sm shadow-green-100'
                : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300 hover:text-gray-700'
            }`}>
            {s === '' ? 'Tất cả' : STATUS_LABELS[s]}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-gray-400">Đang tải…</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-16 flex flex-col items-center gap-3">
            <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center">
              <ShoppingCart size={28} className="text-gray-300" />
            </div>
            <p className="text-gray-400 font-medium">
              {statusFilter ? 'Không có đơn hàng với trạng thái này.' : 'Chưa có đơn hàng nào.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr className="bg-gray-50/80">
                  <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Mã đơn</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Khách hàng</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Sản phẩm</th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Tổng tiền</th>
                  <th className="px-5 py-3.5 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">Trạng thái</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Ngày tạo</th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map(order => (
                  <tr key={order.id} className="hover:bg-gray-50/60 transition-colors group">
                    <td className="px-5 py-4 text-sm font-bold text-[#00ab56]">
                      #{String(order.id ?? '').slice(0, 8).toUpperCase()}
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-sm font-semibold text-gray-800">
                        {order.user?.full_name ?? order.customer_name ?? '—'}
                      </div>
                      <div className="text-xs text-gray-400 mt-0.5">
                        {order.user?.email ?? order.customer_phone ?? ''}
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      {order.items && order.items.length > 0 ? (
                        <div className="flex flex-col gap-1">
                          {order.items.slice(0, 3).map((item, i) => (
                            <div key={item.id ?? i} className="flex items-center gap-1.5 text-xs">
                              <Link
                                href={`/admin/products/${item.product_id}`}
                                className="text-[#00ab56] hover:underline font-medium truncate max-w-[160px]"
                                title={item.product_name ?? item.product_id}
                              >
                                {item.product_name ?? item.product_id}
                              </Link>
                              {item.quantity > 1 && (
                                <span className="text-gray-400">×{item.quantity}</span>
                              )}
                            </div>
                          ))}
                          {order.items.length > 3 && (
                            <span className="text-xs text-gray-400">+{order.items.length - 3} sản phẩm</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-xs text-gray-400">—</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-sm font-bold text-gray-900 text-right whitespace-nowrap">
                      {order.total?.toLocaleString()} ₫
                    </td>
                    <td className="px-5 py-4 text-center">
                      <div className="inline-flex flex-col items-center gap-1">
                        <span className={`inline-flex px-3 py-1 text-xs font-bold rounded-xl border ${STATUS_COLORS[order.status] ?? 'bg-gray-50 text-gray-500'}`}>
                          {STATUS_LABELS[order.status] ?? order.status}
                        </span>
                        <select
                          value={order.status}
                          disabled={updatingId === order.id || getNextStatuses(order.status).length === 0}
                          onChange={(e) => handleStatusChange(order, e.target.value)}
                          className="text-[11px] px-2 py-1 rounded-lg border border-gray-200 bg-white text-gray-600 disabled:opacity-50"
                        >
                          <option value={order.status}>Đổi trạng thái…</option>
                          {getNextStatuses(order.status).map((st) => (
                            <option key={st} value={st}>{STATUS_LABELS[st] ?? st}</option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-400 whitespace-nowrap">
                      {order.created_at ? new Date(order.created_at).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—'}
                    </td>
                    <td className="px-5 py-4 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                        <Link href={`/admin/orders/${order.id}`} prefetch={false}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Chi tiết">
                          <Eye size={15} />
                        </Link>
                        {(order.superai_superai_code || order.superai_carrier_code) && (
                          <button onClick={() => handleSyncSuperAi(order)}
                            disabled={syncingId === order.id}
                            className="p-2 text-gray-400 hover:text-orange-600 hover:bg-orange-50 rounded-lg transition-colors disabled:opacity-50" title="Đồng bộ SuperAI">
                            <RefreshCw size={15} className={syncingId === order.id ? 'animate-spin' : ''} />
                          </button>
                        )}
                        {!UNDELETABLE_STATUSES.has(order.status) && (
                          <button onClick={() => router.push(`/admin/orders/${order.id}/edit`)}
                            className="p-2 text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" title="Sửa đơn">
                            <Edit2 size={15} />
                          </button>
                        )}
                        {!UNDELETABLE_STATUSES.has(order.status) && (
                          <button onClick={() => setDeleteModal({ open: true, order })}
                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Xóa">
                            <Trash2 size={15} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <DeleteModal
        open={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, order: null })}
        onDeleted={fetchOrders}
        order={deleteModal.order}
      />
    </div>
  );
}
