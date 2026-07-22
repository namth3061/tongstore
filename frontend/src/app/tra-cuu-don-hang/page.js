'use client';

/**
 * /tra-cuu-don-hang — Public order tracking.
 * Khách nhập SĐT (không cần đăng nhập) để xem đơn với 2 phần trạng thái:
 *   1) Trạng thái order (hành trình quốc tế → VN) — admin đặt.
 *   2) Vận chuyển nội địa (realtime SuperAI) + mã vận đơn.
 */
import { useState, useCallback } from 'react';
import Link from 'next/link';
import { Search, Loader2, PackageSearch, Truck, Globe2 } from 'lucide-react';
import { formatVND } from '@/lib/formatters';

const STAGE_STYLES = {
  ordered:        'bg-gray-100 text-gray-700',
  purchasing:     'bg-amber-100 text-amber-700',
  shipping_to_vn: 'bg-blue-100 text-blue-700',
  arrived_vn:     'bg-indigo-100 text-indigo-700',
  signed_vn:      'bg-violet-100 text-violet-700',
  domestic:       'bg-cyan-100 text-cyan-700',
  done:           'bg-green-100 text-green-700',
};

function OrderCard({ order }) {
  const ship = order.shipping;
  // Mã đơn vị vận chuyển (spx/jt/vtps...). KHÔNG fallback sang superai_code (mã sàn).
  const carrierCode = ship?.carrier_tracking || null;
  const stageClass = STAGE_STYLES[order.order_stage] || 'bg-gray-100 text-gray-700';

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs text-gray-400">Mã đơn</p>
          <p className="font-mono text-sm font-semibold text-gray-900">#{order.id.slice(0, 8).toUpperCase()}</p>
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400">
            {order.created_at ? new Date(order.created_at).toLocaleDateString('vi-VN') : ''}
          </p>
          <p className="font-bold text-[#00ab56]">{formatVND(order.total)}</p>
        </div>
      </div>

      {/* Items */}
      <ul className="text-sm text-gray-700 space-y-1 border-y border-gray-100 py-3">
        {order.items.map((it, i) => (
          <li key={i} className="flex justify-between gap-3">
            <span className="truncate">
              {it.product_name || 'Sản phẩm'}
              {it.size ? ` (${it.size})` : ''}
            </span>
            <span className="text-gray-400 whitespace-nowrap">× {it.quantity}</span>
          </li>
        ))}
      </ul>

      {/* Thu hộ COD */}
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-500">Thu hộ (COD)</span>
        <span className="font-semibold text-gray-900">{formatVND(order.cod ?? order.total)}</span>
      </div>

      {/* Part 1 — order stage (international journey) */}
      <div className="flex items-start gap-3">
        <Globe2 size={18} className="text-gray-400 mt-0.5 shrink-0" />
        <div className="flex-1">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Trạng thái đơn</p>
          <span className={`inline-flex px-3 py-1 rounded-full text-sm font-semibold ${stageClass}`}>
            {order.order_stage_label}
          </span>
          {order.order_stage_note && (
            <p className="text-sm text-gray-500 mt-1.5">{order.order_stage_note}</p>
          )}
        </div>
      </div>

      {/* Part 2 — domestic shipping (SuperAI) */}
      <div className="flex items-start gap-3">
        <Truck size={18} className="text-gray-400 mt-0.5 shrink-0" />
        <div className="flex-1">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Vận chuyển nội địa</p>
          {ship ? (
            <div className="space-y-1">
              <span className="inline-flex px-3 py-1 rounded-full text-sm font-semibold bg-cyan-50 text-cyan-700">
                {ship.status_name || 'Đang cập nhật'}
              </span>
              <div className="text-sm text-gray-600">
                {ship.carrier_name && <p>Đơn vị vận chuyển: {ship.carrier_name}</p>}
                {carrierCode ? (
                  <p>
                    Mã vận đơn: <span className="font-mono font-semibold text-gray-900">{carrierCode}</span>
                  </p>
                ) : (
                  <p className="text-gray-400">Mã vận đơn: đang cập nhật</p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-sm text-gray-400">Chưa có thông tin vận chuyển nội địa.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function OrderTrackingPage() {
  const [phone, setPhone] = useState('');
  const [orders, setOrders] = useState(null); // null = chưa tra, [] = không có
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const lookup = useCallback(async (e) => {
    e?.preventDefault();
    const p = phone.trim();
    if (p.replace(/\D/g, '').length < 6) {
      setError('Vui lòng nhập số điện thoại hợp lệ.');
      return;
    }
    setLoading(true);
    setError('');
    setOrders(null);
    try {
      const res = await fetch(`/api/orders/track?phone=${encodeURIComponent(p)}`);
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.message || data?.detail || 'Tra cứu thất bại. Vui lòng thử lại.');
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (err) {
      setError(err.message || 'Tra cứu thất bại.');
    } finally {
      setLoading(false);
    }
  }, [phone]);

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-2xl mx-auto px-4 py-10">
        <div className="text-center mb-6">
          <div className="w-12 h-12 rounded-2xl bg-[#00ab56]/10 flex items-center justify-center mx-auto mb-3">
            <PackageSearch className="text-[#00ab56]" size={24} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Tra cứu đơn hàng</h1>
          <p className="text-gray-500 text-sm mt-1">Nhập số điện thoại đặt hàng để xem trạng thái đơn.</p>
        </div>

        {/* Search form */}
        <form onSubmit={lookup} className="flex gap-2 mb-6">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="tel"
              inputMode="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Số điện thoại (VD: 0912409909)"
              className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56] bg-white"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-5 py-3 bg-[#00ab56] text-white rounded-xl text-sm font-semibold hover:bg-[#009046] disabled:opacity-60 flex items-center gap-2"
          >
            {loading && <Loader2 size={16} className="animate-spin" />}
            Tra cứu
          </button>
        </form>

        {error && (
          <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}

        {/* Results */}
        {orders !== null && (
          orders.length === 0 ? (
            <div className="text-center py-12 text-gray-400 text-sm">
              Không tìm thấy đơn hàng cho số điện thoại này.
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-gray-500">{orders.length} đơn hàng</p>
              {orders.map((o) => <OrderCard key={o.id} order={o} />)}
            </div>
          )
        )}

        <div className="text-center mt-8">
          <Link href="/" className="text-sm text-gray-500 hover:text-[#00ab56]">← Về trang chủ</Link>
        </div>
      </div>
    </div>
  );
}
