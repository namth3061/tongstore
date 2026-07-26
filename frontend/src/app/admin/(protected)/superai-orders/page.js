'use client';

import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import { Truck, Loader2, RefreshCw, Copy, Check, Webhook, Search } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';
import { formatVND } from '@/lib/formatters';

function WebhookPanel() {
  const [info, setInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [registering, setRegistering] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [copied, setCopied] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setInfo(await adminApi.getSuperAiWebhook());
    } catch (e) {
      setErr(e.message || 'Không tải được cấu hình webhook.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const register = async () => {
    setRegistering(true);
    setMsg('');
    setErr('');
    try {
      const res = await adminApi.registerSuperAiWebhook();
      setMsg(`Đã đăng ký webhook với SuperAI: ${res?.callback_url ?? ''}`);
      await load();
    } catch (e) {
      setErr(e.message || 'Đăng ký webhook thất bại.');
    } finally {
      setRegistering(false);
    }
  };

  const callbackUrl = info?.callback_url ?? '';
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(callbackUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch { /* ignore */ }
  };

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 space-y-3">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 bg-orange-50 rounded-xl flex items-center justify-center">
          <Webhook size={16} className="text-orange-500" />
        </div>
        <div>
          <h2 className="font-semibold text-gray-900 text-sm">Webhook SuperAI</h2>
          <p className="text-xs text-gray-400">SuperAI tự đẩy đơn/trạng thái mới về DB. Chỉ áp dụng cho đơn phát sinh sau khi đăng ký.</p>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center gap-2 text-sm text-gray-400"><Loader2 size={14} className="animate-spin" /> Đang tải…</div>
      ) : (
        <>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Callback URL (dùng để cấu hình tại khachhang.superai.vn/settings/api)</label>
            <div className="flex gap-2">
              <input readOnly value={callbackUrl}
                className="flex-1 px-3 py-2 rounded-xl border border-gray-200 text-sm bg-gray-50 font-mono text-gray-700" />
              <button onClick={copy}
                className="px-3 py-2 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 flex items-center gap-1.5">
                {copied ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
                {copied ? 'Đã chép' : 'Chép'}
              </button>
            </div>
          </div>

          {info?.remote && (
            <p className="text-xs text-gray-500">
              Cấu hình hiện tại trên SuperAI: <span className="font-mono">{JSON.stringify(info.remote)}</span>
            </p>
          )}
          {info?.error && (
            <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">SuperAI: {info.error}</p>
          )}

          <div className="flex items-center gap-3">
            <button onClick={register} disabled={registering}
              className="flex items-center gap-2 px-4 py-2 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] disabled:opacity-60">
              {registering ? <Loader2 size={14} className="animate-spin" /> : <Webhook size={14} />}
              Đăng ký webhook
            </button>
            <button onClick={load} className="text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1.5">
              <RefreshCw size={14} /> Làm mới
            </button>
          </div>

          {msg && <p className="text-sm text-green-700 bg-green-50 border border-green-200 rounded-xl px-3 py-2">{msg}</p>}
          {err && <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">{err}</p>}
        </>
      )}
    </div>
  );
}

const PAGE_SIZE = 30;
const AUTO_REFRESH_MS = 30000; // 30s — đơn portal về DB qua crawl mỗi 5'

export default function SuperAiOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [autoRefresh, setAutoRefresh] = useState(false);

  const fetchOrders = useCallback(async ({ silent = false } = {}) => {
    if (!silent) setLoading(true);
    try {
      const data = await adminApi.getSuperAiOrders({ search: q || undefined, page, limit: PAGE_SIZE });
      const items = data.data ?? [];
      setOrders(items);
      setTotal(data.total ?? items.length);
    } catch {
      setOrders([]);
    } finally {
      if (!silent) setLoading(false);
    }
  }, [q, page]);

  useEffect(() => { fetchOrders(); }, [fetchOrders]);

  // Tự động làm mới định kỳ (silent — không hiện spinner toàn bảng).
  useEffect(() => {
    if (!autoRefresh) return;
    const id = setInterval(() => fetchOrders({ silent: true }), AUTO_REFRESH_MS);
    return () => clearInterval(id);
  }, [autoRefresh, fetchOrders]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="max-w-9xl mx-auto space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-orange-50 flex items-center justify-center">
          <Truck className="text-orange-500" size={20} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Đơn SuperAI</h1>
          <p className="text-gray-400 text-sm mt-0.5">{total} đơn đã đồng bộ từ SuperAI</p>
        </div>
      </div>

      {/* Search */}
      <form onSubmit={(e) => { e.preventDefault(); setPage(1); setQ(search); }} className="flex gap-2">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)}
            placeholder="Mã đơn / SĐT / tên người nhận"
            className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 bg-white" />
        </div>
        <button type="submit" className="px-4 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-semibold hover:bg-[#009046]">Tìm</button>
        <button type="button" onClick={() => fetchOrders()} disabled={loading}
          className="flex items-center gap-1.5 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-semibold text-gray-600 hover:bg-gray-50 disabled:opacity-50">
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} /> Làm mới
        </button>
        <button type="button" onClick={() => setAutoRefresh(v => !v)}
          title={`Tự làm mới mỗi ${AUTO_REFRESH_MS / 1000}s`}
          className={`flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold border transition-colors ${
            autoRefresh
              ? 'bg-[#00ab56] text-white border-[#00ab56] hover:bg-[#009046]'
              : 'border-gray-200 text-gray-600 hover:bg-gray-50'
          }`}>
          <RefreshCw size={14} className={autoRefresh ? 'animate-spin' : ''} />
          Tự làm mới: {autoRefresh ? 'Bật' : 'Tắt'}
        </button>
      </form>

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-gray-400">Đang tải…</p>
          </div>
        ) : orders.length === 0 ? (
          <div className="p-16 flex flex-col items-center gap-3">
            <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center">
              <Truck size={28} className="text-gray-300" />
            </div>
            <p className="text-gray-400 font-medium">Chưa có đơn SuperAI nào được đồng bộ.</p>
            <p className="text-gray-400 text-xs">Đăng ký webhook ở trên; đơn mới trên SuperAI sẽ tự chảy về đây.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px]">
              <thead>
                <tr className="bg-gray-50/80 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                  <th className="px-5 py-3.5 text-left">Mã SuperAI</th>
                  <th className="px-5 py-3.5 text-left">Người nhận</th>
                  <th className="px-5 py-3.5 text-left">Vận chuyển</th>
                  <th className="px-5 py-3.5 text-center">Trạng thái</th>
                  <th className="px-5 py-3.5 text-right">Thu COD</th>
                  <th className="px-5 py-3.5 text-left">Cập nhật</th>
                  <th className="px-5 py-3.5 text-left">Đơn nội bộ</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {orders.map((o) => (
                  <tr key={o.id} className="hover:bg-gray-50/60 transition-colors">
                    <td className="px-5 py-4">
                      <div className="text-sm font-bold text-gray-800 font-mono">{o.superai_code}</div>
                      {o.shortcode && <div className="text-xs text-gray-400 font-mono mt-0.5">{o.shortcode}</div>}
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-sm font-medium text-gray-800">{o.receiver_name ?? '—'}</div>
                      <div className="text-xs text-gray-400 mt-0.5">{o.receiver_phone ?? ''}</div>
                    </td>
                    <td className="px-5 py-4 text-sm text-gray-700">
                      {o.carrier_name ?? o.carrier_code ?? '—'}
                    </td>
                    <td className="px-5 py-4 text-center">
                      <span className="inline-flex px-3 py-1 text-xs font-bold rounded-xl border bg-cyan-50 text-cyan-700 border-cyan-200">
                        {o.status_name ?? o.status ?? '—'}
                      </span>
                    </td>
                    <td className="px-5 py-4 text-sm font-bold text-gray-900 text-right whitespace-nowrap">
                      {formatVND(o.amount ?? 0)}
                    </td>
                    <td className="px-5 py-4 text-xs text-gray-400 whitespace-nowrap">
                      {o.sa_updated_at ?? (o.updated_at ? new Date(o.updated_at).toLocaleString('vi-VN') : '—')}
                    </td>
                    <td className="px-5 py-4 text-sm">
                      {o.order_id ? (
                        <Link href={`/admin/orders/${o.order_id}`} className="text-[#00ab56] hover:underline font-medium">
                          #{o.order_id.slice(0, 8).toUpperCase()}
                        </Link>
                      ) : (
                        <span className="text-gray-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {!loading && totalPages > 1 && (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-4 border-t border-gray-100">
            <p className="text-xs text-gray-400">Trang {page} / {totalPages} · {total} đơn</p>
            <div className="flex items-center gap-1.5">
              <button onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-sm hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                ‹
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                const pg = page <= 3 ? i + 1 : page + i - 2;
                if (pg < 1 || pg > totalPages) return null;
                return (
                  <button key={pg} onClick={() => setPage(pg)}
                    className={`w-8 h-8 flex items-center justify-center rounded-lg text-xs font-semibold transition-colors ${
                      pg === page
                        ? 'bg-[#00ab56] text-white shadow-sm'
                        : 'border border-gray-200 text-gray-500 hover:bg-gray-50'
                    }`}>
                    {pg}
                  </button>
                );
              })}
              <button onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}
                className="w-8 h-8 flex items-center justify-center rounded-lg border border-gray-200 text-sm hover:bg-gray-50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors">
                ›
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
