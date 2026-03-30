'use client';
import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Plus, Trash2, Package, Search } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';

const TAX_RATE = 0.1;

function calcTotals(items) {
  const subtotal = items.reduce((s, i) => s + (i.price_at_purchase || 0) * (i.quantity || 0), 0);
  const tax = Math.round(subtotal * TAX_RATE);
  return { subtotal, tax, total: subtotal + tax };
}

export default function OrderFormClient({ order: existingOrder, mode = 'create' }) {
  const router = useRouter();
  const isEdit = mode === 'edit';

  // Shipping
  const [customer_name, setCustomerName] = useState('');
  const [customer_phone, setCustomerPhone] = useState('');
  const [customer_address, setCustomerAddress] = useState('');

  // Items
  const [items, setItems] = useState([]);
  const [productSearch, setProductSearch] = useState('');
  const [productResults, setProductResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [addError, setAddError] = useState('');

  // Meta
  const [loading, setLoading] = useState(isEdit);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  // Load existing order for edit mode
  useEffect(() => {
    if (!isEdit || !existingOrder?.id) return;
    adminApi.getOrder(existingOrder.id)
      .then(data => {
        setCustomerName(data.customer_name ?? '');
        setCustomerPhone(data.customer_phone ?? '');
        setCustomerAddress(data.customer_address ?? '');
        setItems((data.items ?? []).map(i => ({
          product_id: i.product_id,
          product_name: i.product_name ?? i.product_id,
          quantity: i.quantity,
          unit_id: i.unit_id,
          unit_name: i.unit_name ?? i.unit_id,
          size: i.size,
          price_at_purchase: i.price_at_purchase,
        })));
      })
      .catch(() => setSubmitError('Không tải được đơn hàng.'))
      .finally(() => setLoading(false));
  }, [isEdit, existingOrder?.id]);

  // Product search
  const searchProducts = useCallback(async (q) => {
    if (!q || q.length < 2) { setProductResults([]); return; }
    setSearching(true);
    try {
      const data = await adminApi.getProducts({ search: q, limit: 10 });
      setProductResults(data.products ?? data.data ?? []);
    } catch { setProductResults([]); }
    finally { setSearching(false); }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => searchProducts(productSearch), 300);
    return () => clearTimeout(t);
  }, [productSearch, searchProducts]);

  function addItem(product, unitOverride) {
    setAddError('');
    // Pick the unit to add: use explicit override (from size picker) or auto-select default
    const units = product.product_units ?? [];
    const selectedUnit = unitOverride || units.find(u => u.is_default) || units[0];

    if (!selectedUnit) {
      setAddError('Sản phẩm này chưa có đơn vị tính nào.');
      return;
    }
    if (items.some(i => i.product_id === product.id && i.unit_id === selectedUnit.unit_id)) {
      setAddError('Size này của sản phẩm đã có trong danh sách.');
      return;
    }
    setItems(prev => [...prev, {
      product_id: product.id,
      product_name: product.name,
      unit_id: selectedUnit.unit_id,
      unit_name: selectedUnit.unit_name ?? selectedUnit.unit_id,
      quantity: 1,
      size: selectedUnit.unit_name ?? '',
      price_at_purchase: product.sell_price ?? 0,
    }]);
    setProductSearch('');
    setProductResults([]);
  }

  function removeItem(idx) {
    setItems(prev => prev.filter((_, i) => i !== idx));
  }

  function updateItem(idx, field, value) {
    setItems(prev => prev.map((item, i) => i === idx ? { ...item, [field]: value } : item));
  }

  const { subtotal, tax, total } = calcTotals(items);

  async function handleSubmit() {
    if (items.length === 0) { setSubmitError('Vui lòng thêm ít nhất một sản phẩm.'); return; }
    setSubmitting(true);
    setSubmitError('');
    const payload = {
      customer_name: customer_name || null,
      customer_phone: customer_phone || null,
      customer_address: customer_address || null,
      items: items.map(({ product_id, quantity, size, unit_id }) => ({
        product_id,
        quantity: Number(quantity),
        size: size || null,
        unit_id,
      })),
    };
    try {
      if (isEdit) {
        await adminApi.editOrder(existingOrder.id, payload);
        router.push(`/admin/orders/${existingOrder.id}`);
      } else {
        await adminApi.createOrder(payload);
        router.push('/admin/orders');
      }
    } catch (err) {
      setSubmitError(err.message || 'Lưu thất bại.');
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-9xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex items-center gap-4">
        <button onClick={() => router.back()} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft size={20} className="text-gray-500" />
        </button>
        <h1 className="text-xl font-bold text-gray-900">
          {isEdit ? 'Sửa đơn hàng' : 'Tạo đơn hàng mới'}
        </h1>
      </div>

      {submitError && (
        <div className="px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">{submitError}</div>
      )}

      {/* Shipping info */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <h2 className="font-semibold text-gray-900 mb-4">Thông tin giao hàng</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Họ tên người nhận</label>
            <input type="text" value={customer_name}
              onChange={e => setCustomerName(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56]"
              placeholder="Nguyễn Văn A" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-500 mb-1">Số điện thoại</label>
            <input type="text" value={customer_phone}
              onChange={e => setCustomerPhone(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56]"
              placeholder="0901 234 567" />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-gray-500 mb-1">Địa chỉ giao hàng</label>
            <textarea value={customer_address}
              onChange={e => setCustomerAddress(e.target.value)}
              rows={2}
              className="w-full px-4 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] resize-none"
              placeholder="123 Đường ABC, Phường XYZ, Quận 1, TP.HCM" />
          </div>
        </div>
      </div>

      {/* Product search + items */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
        <h2 className="font-semibold text-gray-900 mb-4">Danh sách sản phẩm</h2>

        {/* Search */}
        <div className="relative mb-4">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" value={productSearch}
            onChange={e => setProductSearch(e.target.value)}
            placeholder="Tìm sản phẩm theo tên..."
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-gray-200 text-sm bg-gray-50 focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56]" />
          {searching && <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 animate-spin" />}
          {productResults.length > 0 && (
            <div className="absolute z-10 top-full mt-1 w-full bg-white border border-gray-200 rounded-xl shadow-lg max-h-60 overflow-y-auto">
              {productResults.map(p => {
                const units = p.product_units ?? [];
                if (units.length <= 1) {
                  return (
                    <button key={p.id} onClick={() => addItem(p)}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 text-left transition-colors">
                      <div className="w-9 h-9 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Package size={16} className="text-gray-400" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">{p.name}</p>
                        <p className="text-xs text-gray-400">
                          {Number(p.sell_price ?? 0).toLocaleString()} ₫
                          {p.stock_quantity != null && (
                            <span className="ml-2 text-green-600">Còn {p.stock_quantity}</span>
                          )}
                        </p>
                      </div>
                    </button>
                  );
                }
                // Multiple units → show size selector dropdown
                return (
                  <div key={p.id} className="px-4 py-3 hover:bg-gray-50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Package size={16} className="text-gray-400" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">{p.name}</p>
                        <p className="text-xs text-gray-400">{Number(p.sell_price ?? 0).toLocaleString()} ₫</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {units.map(u => (
                        <button key={u.unit_id}
                          onClick={() => addItem(p, u)}
                          className="flex flex-col items-center px-3 py-1.5 border border-gray-200 rounded-lg hover:border-[#00ab56] hover:text-[#00ab56] transition-colors text-xs">
                          <span className="font-medium">{u.unit_name}</span>
                          {u.quantity_per_unit != null && (
                            <span className="text-gray-400">{u.quantity_per_unit}</span>
                          )}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {addError && <p className="text-red-500 text-xs mb-2">{addError}</p>}

        {/* Items list */}
        {items.length === 0 ? (
          <div className="text-center py-8 text-gray-400 text-sm">
            Chưa có sản phẩm nào. Tìm và thêm sản phẩm bên trên.
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((item, idx) => (
              <div key={idx} className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl">
                <div className="w-9 h-9 bg-white border border-gray-200 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Package size={16} className="text-gray-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{item.product_name}</p>
                  <p className="text-xs text-gray-400">{Number(item.price_at_purchase).toLocaleString()} ₫</p>
                </div>
                {item.unit_name ? (
                  <span className="px-2 py-1 bg-[#00ab56]/10 text-[#00ab56] text-xs font-medium rounded-lg">
                    {item.unit_name}
                  </span>
                ) : (
                  <input type="text" value={item.size || ''}
                    onChange={e => updateItem(idx, 'size', e.target.value)}
                    placeholder="Size"
                    className="w-16 px-2 py-1.5 rounded-lg border border-gray-200 text-xs text-center bg-white" />
                )}
                <input type="number" value={item.quantity}
                  min={1}
                  onChange={e => updateItem(idx, 'quantity', Number(e.target.value))}
                  className="w-16 px-2 py-1.5 rounded-lg border border-gray-200 text-xs text-center bg-white" />
                <button onClick={() => removeItem(idx)}
                  className="p-1.5 text-gray-400 hover:text-red-500 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Totals preview */}
      {items.length > 0 && (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-3">Tổng quan</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Tạm tính:</span>
              <span>{subtotal.toLocaleString()} ₫</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Thuế (10%):</span>
              <span>{tax.toLocaleString()} ₫</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-2 mt-2">
              <span className="font-semibold text-gray-700">Tổng cộng:</span>
              <span className="font-bold text-lg text-[#00ab56]">{total.toLocaleString()} ₫</span>
            </div>
          </div>
        </div>
      )}

      {/* Submit */}
      <div className="flex items-center gap-3 pb-4">
        <button onClick={() => router.back()}
          className="px-6 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50">
          Hủy
        </button>
        <button onClick={handleSubmit} disabled={submitting}
          className="px-6 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] disabled:opacity-60 flex items-center gap-2">
          {submitting && <Loader2 size={14} className="animate-spin" />}
          {isEdit ? 'Lưu thay đổi' : 'Tạo đơn hàng'}
        </button>
      </div>

    </div>
  );
}
