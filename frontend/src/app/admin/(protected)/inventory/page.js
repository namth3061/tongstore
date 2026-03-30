'use client';

import { useState, useEffect, useCallback } from 'react';
import { Search, Warehouse, AlertTriangle, ArrowDown, ArrowUp, ArrowRightLeft, X, Loader2, History, Package } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';

const LOW_STOCK_THRESHOLD = 10;

const TYPE_META = {
  IMPORT:     { label: 'Nhập kho',      color: 'bg-green-50 text-green-700 border-green-200',   icon: ArrowDown },
  EXPORT:     { label: 'Xuất kho',      color: 'bg-orange-50 text-orange-700 border-orange-200', icon: ArrowUp },
  CORRECTION: { label: 'Hiệu chỉnh',    color: 'bg-blue-50 text-blue-700 border-blue-200',     icon: ArrowRightLeft },
};

function AdjustStockModal({ open, onClose, onSaved, product }) {
  const [type, setType]     = useState('IMPORT');
  const [quantity, setQty]  = useState('');
  const [unitOptions, setUnitOptions] = useState([]);
  const [selectedUnitId, setSelectedUnitId] = useState('');
  const [unitLoading, setUnitLoading] = useState(false);
  const [note, setNote]     = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError]   = useState('');

  useEffect(() => {
    if (open) {
      setType('IMPORT');
      setQty('');
      setUnitOptions([]);
      setSelectedUnitId('');
      setUnitLoading(false);
      setNote('');
      setError('');
      setLoading(false);
    }
  }, [open, product]);

  useEffect(() => {
    let mounted = true;
    if (!open || !product?.id) return () => { mounted = false; };
    setUnitLoading(true);
    adminApi.getProduct(product.id)
      .then((res) => {
        if (!mounted) return;
        const detail = res?.data ?? res;
        const units = Array.isArray(detail?.product_units) ? detail.product_units : [];
        const customUnits = units.filter((u) => (u?.unit_type || '').toLowerCase() === 'custom');
        setUnitOptions(customUnits);
        setSelectedUnitId('');
      })
      .catch(() => {
        if (mounted) setUnitOptions([]);
      })
      .finally(() => {
        if (mounted) setUnitLoading(false);
      });
    return () => { mounted = false; };
  }, [open, product]);

  const currentStock = product?.stock_quantity ?? 0;
  const qtyNum = parseInt(quantity) || 0;
  const appliedQty = qtyNum;
  let previewStock = currentStock;
  if (type === 'IMPORT')      previewStock = currentStock + appliedQty;
  else if (type === 'EXPORT') previewStock = Math.max(0, currentStock - appliedQty);
  else if (type === 'CORRECTION') previewStock = qtyNum;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await adminApi.adjustStock(product.id, {
        type,
        quantity: qtyNum,
        ...((type === 'IMPORT' || type === 'EXPORT') ? { unit_id: selectedUnitId || undefined } : {}),
        note: note.trim() || undefined,
      });
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || 'Cập nhật thất bại.');
    } finally {
      setLoading(false);
    }
  };

  if (!open || !product) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#00ab56]/10 flex items-center justify-center">
              <Warehouse size={16} className="text-[#00ab56]" />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">Điều chỉnh tồn kho</h2>
              <p className="text-xs text-gray-400">{product.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={18} />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">{error}</div>
          )}

          {/* Type selector */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Loại điều chỉnh</label>
            <div className="grid grid-cols-3 gap-2">
              {Object.entries(TYPE_META).map(([key, meta]) => {
                const Icon = meta.icon;
                return (
                  <button key={key} type="button" onClick={() => setType(key)}
                    className={`flex flex-col items-center gap-1 py-3 rounded-xl border text-sm font-semibold transition-all ${
                      type === key
                        ? `${meta.color} border-current`
                        : 'bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300'
                    }`}>
                    <Icon size={16} />
                    {meta.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Số lượng {type === 'CORRECTION' ? 'mới' : ''}
            </label>
            <input type="number" min="1" value={quantity}
              onChange={e => setQty(e.target.value)} required
              placeholder="0"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all" />
          </div>

          {(type === 'IMPORT' || type === 'EXPORT') && (
            <>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Chọn đơn vị</label>
                <select
                  value={selectedUnitId}
                  onChange={e => setSelectedUnitId(e.target.value)}
                  required
                  disabled={unitLoading || unitOptions.length === 0}
                  className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all disabled:opacity-60"
                >
                  <option value="">
                    {unitLoading ? 'Đang tải đơn vị...' : (unitOptions.length ? 'Chọn đơn vị custom' : 'Không có đơn vị custom')}
                  </option>
                  {unitOptions.map((u) => (
                    <option key={u.unit_id} value={u.unit_id}>
                      {u.unit_name || u.unit_default_name || u.unit_id}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {/* Note */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Ghi chú</label>
            <textarea value={note} onChange={e => setNote(e.target.value)} rows={2}
              placeholder="Ví dụ: Nhập hàng từ kho Bình Dương"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all resize-none" />
          </div>

          {/* Preview */}
          <div className={`rounded-xl p-4 flex items-center justify-between ${
            type === 'EXPORT' && previewStock < LOW_STOCK_THRESHOLD
              ? 'bg-red-50 border border-red-200'
              : 'bg-blue-50 border border-blue-200'
          }`}>
            <div className="text-sm text-gray-500">
              {type === 'CORRECTION' ? 'Tồn kho mới' : 'Tồn kho sau điều chỉnh'}
            </div>
            <div className="text-right">
              <span className="text-xs text-gray-400 line-through mr-2">{currentStock}</span>
              <span className="text-2xl font-black text-gray-900">→</span>
              <span className="ml-2 text-2xl font-black text-[#00ab56]">{previewStock}</span>
            </div>
          </div>
          {(type === 'IMPORT' || type === 'EXPORT') && qtyNum > 0 && (
            <p className="text-xs text-gray-500 -mt-2">
              Điều chỉnh theo đơn vị đã chọn: {qtyNum}
            </p>
          )}

          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors">
              Hủy
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              Xác nhận
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function StockHistoryDrawer({ open, onClose, product, onDeleted }) {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open && product) {
      setLoading(true);
      adminApi.getStockHistory(product.id)
        .then(data => setHistory(data.data ?? data ?? []))
        .catch(() => setHistory([]))
        .finally(() => setLoading(false));
    }
  }, [open, product]);

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/30 z-40" onClick={onClose} />
      {/* Drawer */}
      <div className="fixed right-0 inset-y-0 z-50 w-96 bg-white shadow-2xl flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <div>
            <h2 className="font-bold text-gray-900">Lịch sử tồn kho</h2>
            <p className="text-xs text-gray-400 mt-0.5">{product?.name}</p>
          </div>
          <button onClick={onClose} className="p-1.5 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">
            <X size={18} />
          </button>
        </div>
        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-8 flex justify-center"><div className="w-8 h-8 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" /></div>
          ) : history.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">Chưa có lịch sử điều chỉnh nào.</div>
          ) : (
            <div className="divide-y divide-gray-50">
              {history.map(item => {
                const meta = TYPE_META[item.type] ?? TYPE_META.CORRECTION;
                const Icon = meta.icon;
                return (
                  <div key={item.id} className="px-5 py-4 hover:bg-gray-50/50 transition-colors">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${meta.color}`}>
                          <Icon size={13} />
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-gray-800">{meta.label}</p>
                          <p className="text-xs text-gray-400">
                            {new Date(item.created_at).toLocaleString('vi-VN')}
                          </p>
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className={`text-sm font-black ${
                          item.type === 'IMPORT' ? 'text-green-600' :
                          item.type === 'EXPORT' ? 'text-orange-600' : 'text-blue-600'
                        }`}>
                          {item.type === 'IMPORT' ? '+' : item.type === 'EXPORT' ? '-' : '→'}{item.quantity_delta}
                        </p>
                        <p className="text-xs text-gray-400">
                          {item.stock_before} → {item.stock_after}
                        </p>
                      </div>
                    </div>
                    {item.note && (
                      <p className="mt-1.5 text-xs text-gray-400 pl-9">{item.note}</p>
                    )}
                    {item.adjusted_by && (
                      <p className="mt-1 text-xs text-gray-400 pl-9">Bởi: {item.adjusted_by}</p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

export default function AdminInventoryPage() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [adjustModal, setAdjustModal] = useState({ open: false, product: null });
  const [historyDrawer, setHistoryDrawer] = useState({ open: false, product: null });

  const normalizeInventoryItem = (item) => ({
    ...item,
    id: item?.id ?? item?.product_id ?? null,
    stock_quantity: item?.stock_quantity ?? item?.current_stock ?? 0,
    category_name: item?.category_name ?? item?.category?.name ?? null,
  });

  const fetchInventory = useCallback(async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (lowStockOnly) params.low_stock = 'true';
      const data = await adminApi.getInventory(params);
      const rawItems = data.items ?? data.data ?? (Array.isArray(data) ? data : []);
      const normalizedItems = (Array.isArray(rawItems) ? rawItems : []).map(normalizeInventoryItem);
      setItems(normalizedItems);
      setTotal(data.total ?? normalizedItems.length);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [search, lowStockOnly]);

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  const lowStockCount = items.filter(i => (i.stock_quantity ?? 0) <= LOW_STOCK_THRESHOLD).length;

  return (
    <div className="max-w-9xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Kho hàng</h1>
          <p className="text-gray-400 text-sm mt-0.5">
            {total} sản phẩm
            {lowStockCount > 0 && (
              <span className="ml-2 text-red-500">· {lowStockCount} sản phẩm sắp hết hàng</span>
            )}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Tìm theo tên hoặc thương hiệu…"
            className="w-full pl-11 pr-4 py-3 rounded-2xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all shadow-sm" />
        </div>
        <button
          onClick={() => setLowStockOnly(v => !v)}
          className={`flex items-center gap-2 px-5 py-3 rounded-2xl text-sm font-semibold border transition-all ${
            lowStockOnly
              ? 'bg-red-50 text-red-600 border-red-200 shadow-sm'
              : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
          }`}>
          <AlertTriangle size={15} />
          Sắp hết hàng ({lowStockCount})
        </button>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-gray-400">Đang tải…</p>
          </div>
        ) : items.length === 0 ? (
          <div className="p-16 flex flex-col items-center gap-3">
            <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center">
              <Warehouse size={28} className="text-gray-300" />
            </div>
            <p className="text-gray-400 font-medium">
              {search || lowStockOnly ? 'Không tìm thấy sản phẩm phù hợp.' : 'Chưa có sản phẩm nào trong kho.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr className="bg-gray-50/80">
                  <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Sản phẩm</th>
                  <th className="px-5 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Danh mục</th>
                  <th className="px-5 py-3.5 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">Tồn kho</th>
                  <th className="px-5 py-3.5 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">Trạng thái</th>
                  <th className="px-5 py-3.5 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {items.map((item, index) => {
                  const isLow = (item.stock_quantity ?? 0) <= LOW_STOCK_THRESHOLD;
                  const rowKey = `${item.id ?? item.product_id ?? item.sku ?? 'inventory-item'}-${index}`;
                  return (
                    <tr key={rowKey}
                      className={`transition-colors group ${isLow ? 'bg-red-50/30' : 'hover:bg-gray-50/60'}`}>
                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          {item.image ? (
                            <img src={item.image} alt={item.name}
                              className="w-10 h-10 rounded-xl object-cover bg-gray-100 flex-shrink-0" />
                          ) : (
                            <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center flex-shrink-0">
                              <Package size={18} className="text-gray-300" />
                            </div>
                          )}
                          <div>
                            <p className="text-sm font-semibold text-gray-800">{item.name}</p>
                            {item.brand && <p className="text-xs text-gray-400">{item.brand}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-4 text-sm text-gray-500">{item.category_name ?? '—'}</td>
                      <td className="px-5 py-4 text-center">
                        <span className={`text-sm font-black ${
                          isLow ? 'text-red-500' : 'text-gray-900'
                        }`}>
                          {item.stock_quantity ?? 0}
                        </span>
                        <span className="text-xs text-gray-400 ml-1">{item.default_unit ?? ''}</span>
                      </td>
                      <td className="px-5 py-4 text-center">
                        {isLow ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-600 border border-red-200">
                            <AlertTriangle size={11} /> Sắp hết
                          </span>
                        ) : (
                          <span className="inline-flex px-2.5 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-600">
                            Còn hàng
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => setHistoryDrawer({ open: true, product: item })}
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Lịch sử">
                            <History size={15} />
                          </button>
                          <button
                            onClick={() => setAdjustModal({ open: true, product: item })}
                            className="p-2 text-gray-400 hover:text-[#00ab56] hover:bg-green-50 rounded-lg transition-colors" title="Điều chỉnh">
                            <ArrowRightLeft size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <AdjustStockModal
        open={adjustModal.open}
        onClose={() => setAdjustModal({ open: false, product: null })}
        onSaved={fetchInventory}
        product={adjustModal.product}
      />
      <StockHistoryDrawer
        open={historyDrawer.open}
        onClose={() => setHistoryDrawer({ open: false, product: null })}
        product={historyDrawer.product}
        onDeleted={fetchInventory}
      />
    </div>
  );
}
