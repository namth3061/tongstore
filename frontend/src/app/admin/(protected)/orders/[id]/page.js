'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Package, ChevronDown, ChevronUp, Edit2, X, RefreshCw } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';

const STATUS_STEPS = [
  { value: 'pending',   label: 'Chờ xử lý',  color: 'bg-yellow-100 text-yellow-700 border-yellow-200', activeBg: 'bg-yellow-50 border-yellow-300' },
  { value: 'ordering',  label: 'Đang đặt hàng', color: 'bg-amber-100 text-amber-700 border-amber-200', activeBg: 'bg-amber-50 border-amber-300' },
  { value: 'confirmed', label: 'Đã xác nhận', color: 'bg-blue-100 text-blue-700 border-blue-200',    activeBg: 'bg-blue-50 border-blue-300' },
  { value: 'shipping',  label: 'Đang giao',   color: 'bg-indigo-100 text-indigo-700 border-indigo-200', activeBg: 'bg-indigo-50 border-indigo-300' },
  { value: 'delivered', label: 'Đã giao',      color: 'bg-green-100 text-green-700 border-green-200',   activeBg: 'bg-green-50 border-green-300' },
];

const STATUS_ORDER = ['pending', 'ordering', 'confirmed', 'shipping', 'delivered'];

// Phần 1: trạng thái hành trình quốc tế → VN (khớp OrderStage backend). Admin đặt thủ công.
const STAGE_OPTIONS = [
  { value: 'ordered',        label: 'Đã đặt hàng' },
  { value: 'purchasing',     label: 'Đang mua hàng' },
  { value: 'shipping_to_vn', label: 'Đang về VN' },
  { value: 'arrived_vn',     label: 'Đã về VN' },
  { value: 'signed_vn',      label: 'Đã ký kho VN' },
  { value: 'domestic',       label: 'Đang giao nội địa' },
  { value: 'done',           label: 'Hoàn tất' },
];

function getNextStatuses(current) {
  if (current === 'pending')   return ['ordering', 'confirmed', 'cancelled'];
  if (current === 'ordering')  return ['confirmed', 'cancelled'];
  if (current === 'confirmed') return ['shipping', 'cancelled'];
  if (current === 'shipping')  return ['delivered'];
  return [];
}

const TYPE_META = {
  pending:    { label: 'Chờ xử lý',  color: 'bg-yellow-50 text-yellow-700 border-yellow-200' },
  ordering:   { label: 'Đang đặt hàng', color: 'bg-amber-50 text-amber-700 border-amber-200' },
  confirmed:  { label: 'Đã xác nhận', color: 'bg-blue-50 text-blue-700 border-blue-200' },
  shipping:   { label: 'Đang giao',   color: 'bg-indigo-50 text-indigo-700 border-indigo-200' },
  delivered:  { label: 'Đã giao',      color: 'bg-green-50 text-green-700 border-green-200' },
  cancelled:  { label: 'Đã hủy',       color: 'bg-red-50 text-red-600 border-red-200' },
};

function StatusStepper({ current, onChange, loading }) {
  const nextStatuses = getNextStatuses(current);

  return (
    <div className="flex items-center gap-0 overflow-x-auto pb-1">
      {STATUS_STEPS.map((step, i) => {
        const isActive   = step.value === current;
        const isPast      = STATUS_ORDER.indexOf(current) > i;
        const isNext      = nextStatuses.includes(step.value);
        const isCancelled = current === 'cancelled';

        return (
          <div key={step.value} className="flex items-center flex-shrink-0">
            {i > 0 && (
              <div className={`w-8 h-0.5 mx-1 ${isPast || (isActive && i === STATUS_ORDER.indexOf(current) - 1) ? 'bg-[#00ab56]' : 'bg-gray-200'}`} />
            )}
            <button
              disabled={loading || (!isActive && !isNext) || isCancelled}
              onClick={() => isNext && onChange(step.value)}
              className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl border-2 text-xs font-bold transition-all ${
                isActive
                  ? `${step.activeBg} border-current ${step.color.split(' ')[1]} ${step.color.split(' ')[0]}`
                  : isPast
                  ? 'bg-green-50 border-green-300 text-green-600 opacity-80'
                  : isNext
                  ? 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300 hover:text-gray-700 cursor-pointer'
                  : 'bg-gray-50 border-gray-100 text-gray-300 cursor-not-allowed'
              }`}
            >
              <span>{step.label}</span>
              {isActive && <span className="w-2 h-2 rounded-full bg-current animate-pulse" />}
            </button>
          </div>
        );
      })}

      {/* Cancelled branch */}
      {current === 'cancelled' && (
        <div className="flex items-center flex-shrink-0 ml-1">
          <div className="w-8 h-0.5 bg-red-300 mx-1" />
          <div className="flex flex-col items-center gap-1 px-3 py-2 rounded-xl border-2 border-red-300 bg-red-50 text-xs font-bold text-red-600">
            <span>Đã hủy</span>
            <span className="w-2 h-2 rounded-full bg-red-500" />
          </div>
        </div>
      )}
      {current !== 'cancelled' && (
        <div className="flex items-center flex-shrink-0 ml-1">
          <div className="w-8 h-0.5 bg-gray-200 mx-1" />
          <button
            disabled={loading || !nextStatuses.includes('cancelled')}
            onClick={() => onChange('cancelled')}
            className={`flex flex-col items-center gap-1 px-3 py-2 rounded-xl border-2 text-xs font-bold transition-all ${
              nextStatuses.includes('cancelled')
                ? 'bg-red-50 border-red-200 text-red-500 hover:border-red-300 cursor-pointer'
                : 'bg-gray-50 border-gray-100 text-gray-300 cursor-not-allowed'
            }`}>
            <span>Hủy đơn</span>
          </button>
        </div>
      )}
    </div>
  );
}

export default function OrderDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState('');

  const [shippingOpen, setShippingOpen] = useState(false);
  const [shippingForm, setShippingForm] = useState({ customer_name: '', customer_phone: '', customer_address: '' });
  const [shippingSaving, setShippingSaving] = useState(false);

  const [stageForm, setStageForm] = useState({ order_stage: 'ordered', order_stage_note: '' });
  const [stageSaving, setStageSaving] = useState(false);

  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');

  useEffect(() => {
    adminApi.getOrder(id)
      .then(data => {
        setOrder(data);
        setShippingForm({
          customer_name: data.customer_name ?? '',
          customer_phone: data.customer_phone ?? '',
          customer_address: data.customer_address ?? '',
        });
        setStageForm({
          order_stage: data.order_stage ?? 'ordered',
          order_stage_note: data.order_stage_note ?? '',
        });
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  const handleStageSave = async () => {
    setStageSaving(true);
    setError('');
    try {
      const updated = await adminApi.updateOrderStage(id, {
        order_stage: stageForm.order_stage,
        order_stage_note: stageForm.order_stage_note || null,
      });
      setOrder(updated);
      setStageForm({
        order_stage: updated.order_stage ?? 'ordered',
        order_stage_note: updated.order_stage_note ?? '',
      });
    } catch (err) {
      setError(err.message || 'Lưu thất bại.');
    } finally {
      setStageSaving(false);
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (!confirm(`Cập nhật trạng thái đơn hàng sang "${TYPE_META[newStatus]?.label ?? newStatus}"?`)) return;
    setUpdating(true);
    setError('');
    try {
      const updated = await adminApi.updateOrderStatus(id, newStatus);
      setOrder(updated);
    } catch (err) {
      setError(err.message || 'Cập nhật thất bại.');
    } finally {
      setUpdating(false);
    }
  };

  const handleSyncSuperAi = async () => {
    setSyncing(true);
    setError('');
    setSyncMsg('');
    try {
      const updated = await adminApi.syncOrderSuperAi(id);
      setOrder(updated);
      setSyncMsg('Đã đồng bộ thông tin vận đơn từ SuperAI.');
    } catch (err) {
      setError(err.message || 'Đồng bộ SuperAI thất bại.');
    } finally {
      setSyncing(false);
    }
  };

  const handleShippingSave = async () => {
    setShippingSaving(true);
    setError('');
    try {
      const updated = await adminApi.editOrder(id, {
        customer_name: shippingForm.customer_name || null,
        customer_phone: shippingForm.customer_phone || null,
        customer_address: shippingForm.customer_address || null,
      });
      setOrder(updated);
      setShippingOpen(false);
    } catch (err) {
      setError(err.message || 'Lưu thất bại.');
    } finally {
      setShippingSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (error && !order) {
    return (
      <div className="max-w-9xl mx-auto text-center py-12">
        <p className="text-red-500 mb-4">{error}</p>
        <button onClick={() => router.push('/admin/orders')} className="px-6 py-2 bg-[#00ab56] text-white rounded-xl font-medium">Quay lại</button>
      </div>
    );
  }

  if (!order) return null;

  const currentMeta = TYPE_META[order.status] ?? { color: 'bg-gray-100 text-gray-600 border-gray-200', label: order.status };
  const isDelivered = order.status === 'delivered';

  return (
    <div className="max-w-9xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => router.push('/admin/orders')} className="p-2 hover:bg-gray-100 rounded-xl transition-colors flex-shrink-0">
          <ArrowLeft size={20} className="text-gray-500" />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900">
            Đơn hàng <span className="text-[#00ab56]">#{id.slice(0, 8).toUpperCase()}</span>
          </h1>
          <p className="text-sm text-gray-500 mt-0.5">
            {order.created_at ? new Date(order.created_at).toLocaleString('vi-VN') : '—'}
          </p>
        </div>
        <span className={`inline-flex px-3 py-1.5 text-sm font-semibold rounded-full border ${currentMeta.color}`}>
          {currentMeta.label}
        </span>
      </div>

      {error && (
        <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">{error}</div>
      )}

      {/* Customer + Summary */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-3">Thông tin khách hàng</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Họ tên:</span>
              <span className="font-medium">{order.user?.full_name ?? order.customer_name ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Email:</span>
              <span>{order.user?.email ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">SĐT:</span>
              <span>{order.customer_phone ?? '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Địa chỉ:</span>
              <span className="text-right max-w-[200px]">{order.customer_address ?? '—'}</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-3">Tổng quan đơn hàng</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Số sản phẩm:</span>
              <span className="font-medium">{order.items?.length ?? 0}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Tạm tính:</span>
              <span>{order.subtotal?.toLocaleString() ?? '—'} ₫</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Thuế (10%):</span>
              <span>{order.tax?.toLocaleString() ?? '—'} ₫</span>
            </div>
            <div className="flex justify-between border-t border-gray-100 pt-2 mt-2">
              <span className="font-semibold text-gray-700">Tổng cộng:</span>
              <span className="font-bold text-lg text-[#00ab56]">{order.total?.toLocaleString()} ₫</span>
            </div>
          </div>
        </div>
      </div>

      {(order.superai_superai_code || order.superai_shortcode || order.superai_carrier_tracking || order.superai_sync_error || order.superai_carrier_code) && (
        <div className="bg-white rounded-2xl shadow-sm border border-orange-100 p-5">
          <div className="flex items-center justify-between mb-3 gap-3">
            <h2 className="font-semibold text-gray-900">Vận đơn SuperAI</h2>
            <button
              onClick={handleSyncSuperAi}
              disabled={syncing}
              className="flex items-center gap-2 px-3 py-1.5 bg-orange-50 text-orange-600 border border-orange-200 rounded-xl text-xs font-bold hover:bg-orange-100 disabled:opacity-60 transition-colors"
              title="Lấy mã vận đơn & trạng thái mới nhất từ SuperAI"
            >
              <RefreshCw size={14} className={syncing ? 'animate-spin' : ''} />
              {syncing ? 'Đang đồng bộ…' : 'Đồng bộ SuperAI'}
            </button>
          </div>
          {syncMsg && (
            <p className="mb-3 text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl px-3 py-2">
              {syncMsg}
            </p>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
            {order.superai_carrier_name && (
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Nhà vận chuyển:</span>
                <span className="font-medium text-right">{order.superai_carrier_name}</span>
              </div>
            )}
            {order.superai_carrier_code && !order.superai_carrier_name && (
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Mã ĐVVC (code):</span>
                <span className="font-mono text-right">{order.superai_carrier_code}</span>
              </div>
            )}
            {order.superai_carrier_tracking && (
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Mã vận đơn ĐVVC:</span>
                <span className="font-mono text-right">{order.superai_carrier_tracking}</span>
              </div>
            )}
            {order.superai_shortcode && (
              <div className="flex justify-between gap-2">
                <span className="text-gray-500">Mã ngắn SuperAI:</span>
                <span className="font-mono text-right">{order.superai_shortcode}</span>
              </div>
            )}
            {order.superai_superai_code && (
              <div className="flex justify-between gap-2 sm:col-span-2">
                <span className="text-gray-500">Mã SuperAI:</span>
                <span className="font-mono text-right break-all">{order.superai_superai_code}</span>
              </div>
            )}
          </div>
          {order.superai_sync_error && (
            <p className="mt-3 text-sm text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              SuperAI: {order.superai_sync_error}
            </p>
          )}
        </div>
      )}

      {/* Items */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">Sản phẩm đã đặt</h2>
        </div>
        {order.items?.length > 0 ? (
          <div className="divide-y divide-gray-100">
            {order.items.map(item => (
              <div key={item.id} className="flex items-center gap-4 px-5 py-4">
                <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center flex-shrink-0">
                  <Package size={20} className="text-gray-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">
                    {item.product_name ?? item.product_id}
                  </p>
                  <p className="text-xs text-gray-500">Size: {item.size ?? '—'} · Qty: {item.quantity}</p>
                </div>
                <p className="text-sm font-semibold text-gray-900 whitespace-nowrap">
                  {(item.price_at_purchase * item.quantity)?.toLocaleString()} ₫
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-gray-400 text-sm">Không có sản phẩm.</div>
        )}
      </div>

      {/* Status stepper */}
      {!isDelivered && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-4">Cập nhật trạng thái</h2>
          <StatusStepper current={order.status} onChange={handleStatusChange} loading={updating} />
          {updating && (
            <div className="flex items-center gap-2 mt-3 text-sm text-gray-500">
              <Loader2 size={14} className="animate-spin" /> Đang cập nhật...
            </div>
          )}
        </div>
      )}
      {isDelivered && (
        <div className="bg-green-50 rounded-2xl border border-green-200 p-5 flex items-center gap-3">
          <div className="w-10 h-10 bg-green-100 rounded-xl flex items-center justify-center flex-shrink-0">
            <Package size={20} className="text-green-600" />
          </div>
          <div>
            <p className="font-semibold text-green-700">Đơn hàng đã giao thành công!</p>
            <p className="text-xs text-green-600 mt-0.5">Không thể thay đổi trạng thái sau khi giao hàng.</p>
          </div>
        </div>
      )}

      {/* Order stage — phần 1: hành trình quốc tế → VN (khách xem khi tra cứu SĐT) */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <h2 className="font-semibold text-gray-900 mb-1">Trạng thái đơn (hành trình về VN)</h2>
        <p className="text-xs text-gray-400 mb-4">
          Phần 1 — admin đặt thủ công, khách xem khi tra cứu bằng SĐT. Phần 2 (vận chuyển nội địa)
          lấy tự động realtime từ SuperAI.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Trạng thái</label>
            <select
              value={stageForm.order_stage}
              onChange={e => setStageForm(p => ({ ...p, order_stage: e.target.value }))}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56]"
            >
              {STAGE_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Ghi chú (tuỳ chọn)</label>
            <input
              type="text"
              value={stageForm.order_stage_note}
              onChange={e => setStageForm(p => ({ ...p, order_stage_note: e.target.value }))}
              placeholder="VD: đã ký kho VN ngày 20/07"
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56]"
            />
          </div>
        </div>
        <div className="mt-3">
          <button
            onClick={handleStageSave}
            disabled={stageSaving}
            className="px-5 py-2 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] disabled:opacity-60 flex items-center gap-2"
          >
            {stageSaving && <Loader2 size={14} className="animate-spin" />}
            Lưu trạng thái
          </button>
        </div>
      </div>

      {/* Shipping info edit */}
      {!isDelivered && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <button
            onClick={() => setShippingOpen(v => !v)}
            className="w-full flex items-center justify-between px-5 py-4 hover:bg-gray-50 transition-colors"
          >
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-blue-50 rounded-xl flex items-center justify-center">
                <Edit2 size={15} className="text-blue-500" />
              </div>
              <div className="text-left">
                <h2 className="font-semibold text-gray-900 text-sm">Thông tin giao hàng</h2>
                <p className="text-xs text-gray-400">Sửa địa chỉ, tên hoặc SĐT người nhận</p>
              </div>
            </div>
            {shippingOpen
              ? <ChevronUp size={18} className="text-gray-400" />
              : <ChevronDown size={18} className="text-gray-400" />
            }
          </button>

          {shippingOpen && (
            <div className="px-5 pb-5 border-t border-gray-100 pt-4 space-y-3">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Họ tên người nhận</label>
                  <input type="text" value={shippingForm.customer_name}
                    onChange={e => setShippingForm(p => ({ ...p, customer_name: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56]" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-500 mb-1">Số điện thoại</label>
                  <input type="text" value={shippingForm.customer_phone}
                    onChange={e => setShippingForm(p => ({ ...p, customer_phone: e.target.value }))}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56]" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 mb-1">Địa chỉ giao hàng</label>
                <textarea value={shippingForm.customer_address}
                  onChange={e => setShippingForm(p => ({ ...p, customer_address: e.target.value }))}
                  rows={2}
                  className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] resize-none" />
              </div>
              <div className="flex gap-3">
                <button onClick={() => setShippingOpen(false)}
                  className="px-5 py-2 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50">
                  Hủy
                </button>
                <button onClick={handleShippingSave} disabled={shippingSaving}
                  className="px-5 py-2 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] disabled:opacity-60 flex items-center gap-2">
                  {shippingSaving && <Loader2 size={14} className="animate-spin" />}
                  Lưu thay đổi
                </button>
              </div>
            </div>
          )}
        </div>
      )}

    </div>
  );
}
