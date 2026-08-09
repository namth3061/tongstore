'use client';

/**
 * /tra-cuu-don-hang — Public order tracking (CHỈ đơn SuperAI).
 * Khách nhập SĐT (không cần đăng nhập) để xem: trạng thái vận chuyển + mã vận đơn
 * của đơn vị vận chuyển (spx/jt/vtps…), tên hàng hoá và tiền thu hộ (COD).
 * Dữ liệu lấy từ các đơn SuperAI đã đồng bộ về hệ thống qua webhook.
 */
import { useState, useCallback } from 'react';
import Link from 'next/link';
import { Search, Loader2, PackageSearch, Truck, MapPin, Route, ExternalLink, Phone, CalendarClock } from 'lucide-react';
import { formatVND } from '@/lib/formatters';

/** 'YYYY-MM-DD' → 'DD/MM' (không lệ thuộc timezone). Trả '' nếu không hợp lệ. */
function formatDayMonth(iso) {
  if (!iso) return '';
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  return m ? `${m[3]}/${m[2]}` : '';
}

function OrderCard({ order }) {
  const carrierCode = order.carrier_code || null; // mã vận đơn ĐVVC (spx/jt/vtps…)
  const etaFrom = formatDayMonth(order.est_delivery_from);
  const etaTo = formatDayMonth(order.est_delivery_to);
  const etaText = etaFrom && etaTo ? (etaFrom === etaTo ? etaFrom : `${etaFrom} – ${etaTo}`) : '';

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div>
          <p className="text-xs text-gray-400">Mã đơn SuperAI</p>
          <p className="font-mono text-sm font-semibold text-gray-900">{order.superai_code}</p>
          {order.shortcode && <p className="font-mono text-xs text-gray-400">{order.shortcode}</p>}
        </div>
        <div className="text-right">
          <p className="text-xs text-gray-400">Thu hộ (COD)</p>
          <p className="font-bold text-[#00ab56]">{formatVND(order.amount ?? 0)}</p>
        </div>
      </div>

      {/* Items (tên hàng hoá) */}
      {order.items?.length > 0 && (
        <ul className="text-sm text-gray-700 space-y-1 border-y border-gray-100 py-3">
          {order.items.map((it, i) => (
            <li key={i} className="flex justify-between gap-3">
              <span className="flex-1">{it.name || 'Sản phẩm'}</span>
              {it.quantity > 1 && (
                <span className="text-gray-400 whitespace-nowrap">× {it.quantity}</span>
              )}
            </li>
          ))}
        </ul>
      )}

      {/* Giao đến đâu (địa chỉ người nhận) */}
      {order.receiver_address && (
        <div className="flex items-start gap-3">
          <MapPin size={18} className="text-gray-400 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Giao đến</p>
            <p className="text-sm text-gray-700">{order.receiver_address}</p>
          </div>
        </div>
      )}

      {/* Vận chuyển */}
      <div className="flex items-start gap-3">
        <Truck size={18} className="text-gray-400 mt-0.5 shrink-0" />
        <div className="flex-1">
          <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Trạng thái vận chuyển</p>
          <span className="inline-flex px-3 py-1 rounded-full text-sm font-semibold bg-cyan-50 text-cyan-700">
            {order.status_name || 'Đang cập nhật'}
          </span>
          {etaText && (
            <p className="flex items-center gap-1.5 text-sm mt-2">
              <CalendarClock size={15} className="text-[#00ab56] shrink-0" />
              <span className="text-gray-600">Dự kiến giao:</span>
              <span className="font-semibold text-[#00ab56]">{etaText}</span>
            </p>
          )}
          <div className="text-sm text-gray-600 mt-1.5">
            {order.carrier_name && <p>Đơn vị vận chuyển: {order.carrier_name}</p>}
            {carrierCode ? (
              <p>
                Mã vận đơn: <span className="font-mono font-semibold text-gray-900">{carrierCode}</span>
              </p>
            ) : (
              <p className="text-gray-400">Mã vận đơn: đang cập nhật</p>
            )}
          </div>
        </div>
      </div>

      {/* Theo dõi hành trình */}
      {(order.carrier_status_name || order.link_tracking) && (
        <div className="flex items-start gap-3 border-t border-gray-100 pt-4">
          <Route size={18} className="text-gray-400 mt-0.5 shrink-0" />
          <div className="flex-1">
            <p className="text-xs font-semibold text-gray-500 uppercase mb-1">Theo dõi hành trình</p>
            {order.carrier_status_name && (
              <p className="text-sm text-gray-700">{order.carrier_status_name}</p>
            )}
            {order.link_tracking && (
              <>
                <a
                  href={order.link_tracking}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 mt-2 px-3 py-1.5 rounded-lg bg-[#00ab56]/10 text-[#00ab56] text-sm font-semibold hover:bg-[#00ab56]/15"
                >
                  <ExternalLink size={14} /> Xem hành trình chi tiết
                </a>
                <p className="flex items-start gap-1.5 text-xs text-gray-400 mt-2">
                  <Phone size={13} className="mt-0.5 shrink-0" />
                  <span>Số điện thoại người giao hàng được hiển thị trên trang hành trình của đơn vị vận chuyển khi đơn đang được giao.</span>
                </p>
              </>
            )}
          </div>
        </div>
      )}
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
      const res = await fetch(`/api/superai/track?phone=${encodeURIComponent(p)}`);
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
          <p className="text-gray-500 text-sm mt-1">Nhập số điện thoại đặt hàng để xem trạng thái vận chuyển.</p>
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
              {orders.map((o) => <OrderCard key={o.superai_code} order={o} />)}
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
