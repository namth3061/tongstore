'use client';

import { useState, useEffect } from 'react';
import { Package, ShoppingCart, Users, Layers, TrendingUp, Eye, ArrowUpRight, ArrowDownRight, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { adminApi } from '@/lib/adminApi';
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, BarChart, Bar,
} from 'recharts';

const CHART_COLORS = ['#00ab56', '#3b82f6', '#8b5cf6', '#f59e0b', '#ef4444'];

const STATUS_COLORS_MAP = {
  pending:    { bg: 'bg-yellow-50 text-yellow-700',   label: 'Chờ xử lý' },
  ordering:   { bg: 'bg-amber-50 text-amber-700',     label: 'Đang đặt hàng' },
  confirmed:  { bg: 'bg-blue-50 text-blue-700',        label: 'Đã xác nhận' },
  shipping:   { bg: 'bg-indigo-50 text-indigo-700',     label: 'Đang giao' },
  delivered:  { bg: 'bg-green-50 text-green-700',       label: 'Đã giao' },
  cancelled:  { bg: 'bg-red-50 text-red-600',          label: 'Đã hủy' },
};

function StatCard({ label, value, icon: Icon, color, bgColor, href, loading }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="bg-white rounded-2xl p-5 border border-gray-100 hover:border-gray-200 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 group"
    >
      <div className="flex items-start justify-between mb-4">
        <div className={`w-11 h-11 rounded-2xl ${bgColor} flex items-center justify-center`}>
          <Icon size={20} className={color} />
        </div>
      </div>
      {loading ? (
        <div className="h-8 w-20 bg-gray-100 rounded animate-pulse mb-0.5" />
      ) : (
        <p className="text-3xl font-black text-gray-900 mb-0.5">
          {typeof value === 'number' ? value.toLocaleString() : (value ?? '—')}
        </p>
      )}
      <p className="text-sm text-gray-400 font-medium">{label}</p>
    </Link>
  );
}

const PERIODS = [
  { label: '7 ngày', days: 7 },
  { label: '30 ngày', days: 30 },
  { label: '90 ngày', days: 90 },
];

function formatDate(str) {
  if (!str) return '';
  const d = new Date(str);
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' });
}

function formatVND(v) {
  if (v == null) return '0';
  if (v >= 1000000) return `${(v / 1000000).toFixed(1)}M`;
  if (v >= 1000) return `${(v / 1000).toFixed(0)}K`;
  return v.toString();
}

const TOOLTIP_STYLE = {
  backgroundColor: '#fff',
  border: '1px solid #e5e7eb',
  borderRadius: '12px',
  boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
  fontSize: '12px',
};

export default function AdminDashboardPage() {
  const [summary, setSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  const [period, setPeriod] = useState(30);
  const [revenueData, setRevenueData] = useState([]);
  const [revenueLoading, setRevenueLoading] = useState(true);

  const [statusData, setStatusData] = useState([]);
  const [statusLoading, setStatusLoading] = useState(true);

  const [topProducts, setTopProducts] = useState([]);
  const [topLoading, setTopLoading] = useState(true);

  const [recentOrders, setRecentOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);

  // Summary
  useEffect(() => {
    setSummaryLoading(true);
    adminApi.getDashboardSummary()
      .then(data => setSummary(data?.data ?? data ?? {}))
      .catch(() => setSummary({}))
      .finally(() => setSummaryLoading(false));
  }, []);

  // Revenue series
  useEffect(() => {
    setRevenueLoading(true);
    const now = new Date();
    const from = new Date(now);
    from.setDate(from.getDate() - period);
    const fromStr = from.toISOString().split('T')[0];
    const toStr = now.toISOString().split('T')[0];
    adminApi.getDashboardRevenue({ from_date: fromStr, to_date: toStr, group_by: 'day' })
      .then(data => {
        const arr = data?.data ?? data?.items ?? (Array.isArray(data) ? data : []);
        setRevenueData(arr.map(d => ({
          date: formatDate(d.date),
          revenue: Number(d.revenue ?? 0),
        })));
      })
      .catch(() => setRevenueData([]))
      .finally(() => setRevenueLoading(false));
  }, [period]);

  // Orders by status
  useEffect(() => {
    setStatusLoading(true);
    adminApi.getDashboardOrdersByStatus()
      .then(data => {
        const arr = data?.data ?? data?.items ?? (Array.isArray(data) ? data : []);
        setStatusData(arr.map(d => ({
          name: STATUS_COLORS_MAP[d.status]?.label ?? d.status,
          value: Number(d.count ?? 0),
          status: d.status,
        })).filter(d => d.value > 0));
      })
      .catch(() => setStatusData([]))
      .finally(() => setStatusLoading(false));
  }, []);

  // Top products
  useEffect(() => {
    setTopLoading(true);
    adminApi.getDashboardTopProducts({ limit: 10 })
      .then(data => {
        const arr = data?.data ?? data?.items ?? (Array.isArray(data) ? data : []);
        setTopProducts(arr.map(d => ({
          name: d.product_name ?? d.name ?? '—',
          qty: Number(d.total_quantity ?? d.total_sold ?? d.quantity_sold ?? 0),
        })));
      })
      .catch(() => setTopProducts([]))
      .finally(() => setTopLoading(false));
  }, []);

  // Recent orders
  useEffect(() => {
    setOrdersLoading(true);
    adminApi.getDashboardRecentOrders({ limit: 10 })
      .then(data => {
        const arr = data.data ?? data.orders ?? [];
        setRecentOrders(arr);
      })
      .catch(() => setRecentOrders([]))
      .finally(() => setOrdersLoading(false));
  }, []);

  const totalStatusCount = statusData.reduce((s, d) => s + d.value, 0);
  const maxTopQty = Math.max(...topProducts.map(d => d.qty), 1);

  return (
    <div className="max-w-9xl mx-auto space-y-6">

      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Tổng quan</h1>
        <p className="text-gray-400 text-sm mt-0.5">Cập nhật hoạt động cửa hàng của bạn.</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Đơn hàng hôm nay"
          value={summary?.orders_today ?? 0}
          icon={ShoppingCart}
          color="text-[#00ab56]"
          bgColor="bg-green-50"
          href="/admin/orders"
          loading={summaryLoading}
        />
        <StatCard
          label="Doanh thu hôm nay"
          value={summary?.revenue_today != null ? `${summary.revenue_today.toLocaleString()} ₫` : '—'}
          icon={TrendingUp}
          color="text-blue-500"
          bgColor="bg-blue-50"
          href="/admin/orders"
          loading={summaryLoading}
        />
        <StatCard
          label="Khách hàng"
          value={summary?.total_customers ?? 0}
          icon={Users}
          color="text-purple-500"
          bgColor="bg-purple-50"
          href="/admin/customers"
          loading={summaryLoading}
        />
        <StatCard
          label="Sắp hết hàng"
          value={summary?.low_stock_count ?? 0}
          icon={AlertTriangle}
          color="text-red-500"
          bgColor="bg-red-50"
          href="/admin/inventory"
          loading={summaryLoading}
        />
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

        {/* Revenue chart */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#00ab56]/10 flex items-center justify-center">
                <TrendingUp size={16} className="text-[#00ab56]" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-900 text-sm">Doanh thu</h2>
                <p className="text-xs text-gray-400">Biến động theo thời gian</p>
              </div>
            </div>
            <div className="flex gap-1">
              {PERIODS.map(p => (
                <button key={p.days} onClick={() => setPeriod(p.days)}
                  className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                    period === p.days
                      ? 'bg-[#00ab56] text-white'
                      : 'text-gray-400 hover:text-gray-600 hover:bg-gray-100'
                  }`}>
                  {p.label}
                </button>
              ))}
            </div>
          </div>
          <div className="px-4 py-4" style={{ height: 220 }}>
            {revenueLoading ? (
              <div className="h-full flex items-center justify-center">
                <div className="w-8 h-8 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : revenueData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-gray-400 text-sm">Chưa có dữ liệu</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={200}>
                <LineChart data={revenueData} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} />
                  <YAxis tickFormatter={formatVND} tick={{ fontSize: 11, fill: '#9ca3af' }} tickLine={false} axisLine={false} width={48} />
                  <Tooltip formatter={v => [v.toLocaleString() + ' ₫', 'Doanh thu']} contentStyle={TOOLTIP_STYLE} />
                  <Line type="monotone" dataKey="revenue" stroke="#00ab56" strokeWidth={2.5} dot={false} activeDot={{ r: 4, fill: '#00ab56' }} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        {/* Orders by status donut */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center gap-2.5 px-6 py-4 border-b border-gray-100">
            <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
              <ShoppingCart size={16} className="text-blue-500" />
            </div>
            <div>
              <h2 className="font-semibold text-gray-900 text-sm">Đơn hàng theo trạng thái</h2>
              <p className="text-xs text-gray-400">{totalStatusCount} đơn hàng</p>
            </div>
          </div>
          <div className="px-4 py-4">
            {statusLoading ? (
              <div className="h-40 flex items-center justify-center">
                <div className="w-8 h-8 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
              </div>
            ) : statusData.length === 0 ? (
              <div className="h-40 flex items-center justify-center text-gray-400 text-sm">Chưa có dữ liệu</div>
            ) : (
              <div className="flex flex-col items-center gap-3">
                <div style={{ width: 160, height: 160 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={statusData} cx="50%" cy="50%" innerRadius={52} outerRadius={72}
                        paddingAngle={3} dataKey="value" strokeWidth={0}>
                        {statusData.map((entry, i) => (
                          <Cell key={entry.status} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip formatter={v => [v, 'Đơn hàng']} contentStyle={TOOLTIP_STYLE} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="w-full space-y-1.5">
                  {statusData.map((item, i) => (
                    <div key={item.status} className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                        <span className="text-gray-600">{item.name}</span>
                      </div>
                      <span className="font-semibold text-gray-900">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Bottom row: Top Products + Recent Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

        {/* Top products */}
        <div className="lg:col-span-2 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-orange-50 flex items-center justify-center">
                <Package size={16} className="text-orange-500" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-900 text-sm">Sản phẩm bán chạy</h2>
                <p className="text-xs text-gray-400">Top {topProducts.length} theo số lượng</p>
              </div>
            </div>
            <Link href="/admin/products"
              className="flex items-center gap-1 text-xs text-[#00ab56] hover:text-[#008a45] font-semibold transition-colors">
              Chi tiết <Eye size={13} />
            </Link>
          </div>
          <div className="px-5 py-4 space-y-3">
            {topLoading ? (
              <div className="space-y-2">
                {[1,2,3,4,5].map(i => <div key={i} className="h-5 bg-gray-100 rounded animate-pulse" style={{ width: `${70 - i*10}%` }} />)}
              </div>
            ) : topProducts.length === 0 ? (
              <div className="py-6 text-center text-gray-400 text-sm">Chưa có dữ liệu.</div>
            ) : topProducts.map((p, i) => (
              <div key={i} className="flex items-center gap-3">
                <span className="text-xs font-bold text-gray-300 w-4 flex-shrink-0">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-xs font-medium text-gray-700 truncate">{p.name}</span>
                    <span className="text-xs font-semibold text-gray-900 ml-2 flex-shrink-0">{p.qty}</span>
                  </div>
                  <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className="h-full bg-[#00ab56] rounded-full transition-all"
                      style={{ width: `${(p.qty / maxTopQty) * 100}%` }} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent orders */}
        <div className="lg:col-span-3 bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-[#00ab56]/10 flex items-center justify-center">
                <TrendingUp size={16} className="text-[#00ab56]" />
              </div>
              <div>
                <h2 className="font-semibold text-gray-900 text-sm">Đơn hàng gần đây</h2>
                <p className="text-xs text-gray-400">{recentOrders.length} đơn mới nhất</p>
              </div>
            </div>
            <Link href="/admin/orders" prefetch={false}
              className="flex items-center gap-1 text-xs text-[#00ab56] hover:text-[#008a45] font-semibold transition-colors">
              Xem tất cả <Eye size={13} />
            </Link>
          </div>

          {ordersLoading ? (
            <div className="p-8 flex justify-center">
              <div className="w-8 h-8 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
            </div>
          ) : recentOrders.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">Chưa có đơn hàng nào.</div>
          ) : (
            <div className="divide-y divide-gray-50 max-h-80 overflow-y-auto">
              {recentOrders.map(order => {
                const statusMeta = STATUS_COLORS_MAP[order.status] ?? { bg: 'bg-gray-50 text-gray-600', label: order.status };
                return (
                  <Link key={order.id} href={`/admin/orders/${order.id}`} prefetch={false}
                    className="flex items-center gap-4 px-6 py-3.5 hover:bg-gray-50 transition-colors group">
                    <div className="w-9 h-9 bg-blue-50 rounded-xl flex items-center justify-center flex-shrink-0 group-hover:bg-blue-100 transition-colors">
                      <ShoppingCart size={16} className="text-blue-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-gray-800 truncate">
                        #{String(order.id ?? '').slice(0, 8).toUpperCase()}
                      </p>
                      <p className="text-xs text-gray-400 mt-0.5 truncate">
                        {order.user?.full_name ?? order.customer_name ?? 'Khách vãng lai'}
                      </p>
                    </div>
                    <span className={`flex-shrink-0 inline-flex px-2.5 py-1 text-xs font-semibold rounded-full ${statusMeta.bg}`}>
                      {statusMeta.label}
                    </span>
                    <p className="text-sm font-bold text-gray-900 flex-shrink-0">
                      {order.total?.toLocaleString()} ₫
                    </p>
                    <Eye size={13} className="text-gray-300 group-hover:text-[#00ab56] flex-shrink-0 transition-colors" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </div>

    </div>
  );
}
