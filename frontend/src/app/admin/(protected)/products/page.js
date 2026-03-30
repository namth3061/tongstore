'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Eye, Search, Loader2, X, ImageIcon, PackageX, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { adminApi } from '@/lib/adminApi';

function DeleteModal({ open, onClose, onDeleted, product }) {
  const [loading, setLoading] = useState(false);
  const [error,  setError]      = useState('');

  useEffect(() => { if (open) { setError(''); setLoading(false); } }, [open]);

  const handleDelete = async () => {
    setLoading(true); setError('');
    try {
      await adminApi.deleteProduct(product.id);
      onDeleted(); onClose();
    } catch (err) { setError(err.message || 'Xóa thất bại.'); }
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
          <h3 className="font-bold text-gray-900 text-lg mb-1">Xóa sản phẩm?</h3>
          <p className="text-sm text-gray-400">
            <span className="font-medium text-gray-600">{product?.name}</span> sẽ bị xóa vĩnh viễn.
          </p>
          {error && <div className="mt-3 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm text-left">{error}</div>}
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors">Hủy</button>
          <button onClick={handleDelete} disabled={loading}
            className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-sm font-bold hover:bg-red-600 disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
            {loading && <Loader2 size={14} className="animate-spin" />}
            Xóa
          </button>
        </div>
      </div>
    </div>
  );
}

export default function AdminProductsPage() {
  const [products,     setProducts]     = useState([]);
  const [categories,   setCategories]   = useState([]);
  const [total,        setTotal]        = useState(0);
  const [loading,      setLoading]      = useState(true);
  const [search,       setSearch]       = useState('');
  const [sort,         setSort]         = useState('newest');
  const [page,         setPage]         = useState(1);
  const [pageSize]     = useState(20);
  const [error,        setError]        = useState('');
  const [deleteModal,  setDeleteModal]  = useState({ open: false, product: null });

  const fetchProducts = useCallback(async (s = search, p = page) => {
    setLoading(true);
    try {
      const data = await adminApi.getProducts({ search: s || undefined, page: p, page_size: pageSize, sort });
      const items = data.products ?? data.items ?? data.data ?? (Array.isArray(data) ? data : []);
      setProducts(items);
      setTotal(data.total ?? data.count ?? items.length);
      setError('');
    } catch (err) {
      console.error('[AdminProductsPage] getProducts failed:', err);
      setProducts([]);
      setTotal(0);
      setError(err?.message || 'Không thể tải danh sách sản phẩm. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, search, sort]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  useEffect(() => {
    adminApi.getCategories()
      .then((data) => {
        const items = data.categories ?? data.items ?? data.data ?? (Array.isArray(data) ? data : []);
        setCategories(items);
      })
      .catch(() => setCategories([]));
  }, []);

  const totalPages = Math.ceil(total / pageSize);
  const categoryMap = new Map(categories.map((c) => [c.id, c.title]));

  return (
    <div className="max-w-9xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sản phẩm</h1>
          <p className="text-gray-400 text-sm mt-0.5">{total} sản phẩm</p>
        </div>
        <Link href="/admin/products/new"
          className="flex items-center gap-2 px-5 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] transition-all shadow-sm shadow-green-100 hover:shadow-green-200 hover:-translate-y-0.5">
          <Plus size={18} /> Thêm sản phẩm
        </Link>
      </div>

      {/* Search + Sort */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" value={search}
            onChange={e => { setSearch(e.target.value); setPage(1); }}
            placeholder="Tìm theo tên, slug, thương hiệu…"
            className="w-full pl-11 pr-4 py-3 rounded-2xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all shadow-sm" />
        </div>
        <div className="relative">
          <select value={sort}
            onChange={e => { setSort(e.target.value); setPage(1); }}
            className="appearance-none pl-4 pr-10 py-3 rounded-2xl border border-gray-200 text-sm bg-white font-medium text-gray-600 focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all shadow-sm cursor-pointer hover:border-gray-300">
            <option value="newest">Mới nhất</option>
            <option value="name_asc">Tên A → Z</option>
            <option value="price_asc">Giá thấp → cao</option>
            <option value="price_desc">Giá cao → thấp</option>
          </select>
          <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {error && !loading && (
          <div className="mx-4 mt-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
            {error}
          </div>
        )}
        {loading ? (
          <div className="p-16 flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-gray-400">Đang tải…</p>
          </div>
        ) : products.length === 0 ? (
          <div className="p-16 flex flex-col items-center gap-3">
            <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center">
              <PackageX size={28} className="text-gray-300" />
            </div>
            <p className="text-gray-400 font-medium">
              {search ? 'Không tìm thấy sản phẩm phù hợp.' : 'Chưa có sản phẩm nào.'}
            </p>
            {!search && (
              <Link href="/admin/products/new" className="text-sm text-[#00ab56] hover:underline font-medium">
                + Tạo sản phẩm đầu tiên
              </Link>
            )}
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[800px]">
                <thead>
                  <tr className="bg-gray-50/80">
                    <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Hình ảnh</th>
                    <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Tên sản phẩm</th>
                    <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Thương hiệu</th>
                    <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Danh mục</th>
                    <th className="px-4 py-3.5 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Giá gốc</th>
                    <th className="px-4 py-3.5 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">Giảm</th>
                    <th className="px-4 py-3.5 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Giá bán</th>
                    <th className="px-4 py-3.5 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">Tồn kho</th>
                    <th className="px-4 py-3.5 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {products.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50/60 transition-colors group">
                      <td className="px-4 py-3">
                        {p.image ? (
                          <img src={p.image} alt={p.name}
                            className="w-12 h-12 object-cover rounded-xl border border-gray-100"
                            onError={e => { e.target.outerHTML = '<div class="w-12 h-12 rounded-xl border border-gray-100 bg-gray-50 flex items-center justify-center"><svg class="w-5 h-5 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" stroke-width="2"/><circle cx="8.5" cy="8.5" r="1.5" stroke-width="2"/><path stroke-width="2" d="M21 15l-5-5L5 21"/></svg></div>'; }}
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-xl border border-gray-100 bg-gray-50 flex items-center justify-center">
                            <ImageIcon size={18} className="text-gray-300" />
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 max-w-xs">
                        <div className="text-sm font-semibold text-gray-800 truncate">{p.name}</div>
                        {p.slug && (
                          <Link
                            href={`/san-pham/${p.slug}`}
                            className="text-xs text-blue-500 hover:text-blue-700 hover:underline"
                            title={`Mở trang chi tiết: ${p.slug}`}
                          >
                            {p.slug}
                          </Link>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-400">{p.brand ?? '—'}</td>
                      <td className="px-4 py-3 text-sm text-gray-400">
                        {categoryMap.get(p.category_id) ?? p.category?.title ?? p.category_name ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-300 text-right line-through">{p.price?.toLocaleString()} ₫</td>
                      <td className="px-4 py-3 text-center">
                        {p.discount_percent > 0 ? (
                          <span className="inline-block px-2 py-0.5 bg-red-50 text-red-500 text-xs font-bold rounded-lg">
                            -{p.discount_percent}%
                          </span>
                        ) : (
                          <span className="text-gray-200 text-xs">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-sm font-bold text-[#00ab56] text-right">
                        {p.sell_price?.toLocaleString()} ₫
                      </td>
                      <td className="px-4 py-3 text-center">
                        {p.stock_quantity > 0 ? (
                          <span className="inline-flex px-2.5 py-1 text-xs font-semibold bg-green-50 text-green-600 rounded-lg">
                            {p.stock_quantity}
                          </span>
                        ) : (
                          <span className="inline-flex px-2.5 py-1 text-xs font-semibold bg-red-50 text-red-500 rounded-lg">Hết hàng</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                          <Link href={`/admin/products/${p.id}`}
                            className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Chi tiết">
                            <Eye size={15} />
                          </Link>
                          <Link href={`/admin/products/${p.id}/edit`}
                            className="p-2 text-gray-400 hover:text-[#00ab56] hover:bg-green-50 rounded-lg transition-colors" title="Sửa">
                            <Pencil size={15} />
                          </Link>
                          <button onClick={() => setDeleteModal({ open: true, product: p })}
                            className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Xóa">
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-5 py-4 border-t border-gray-100">
                <p className="text-xs text-gray-400">Trang {page} / {totalPages} · {total} sản phẩm</p>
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
          </>
        )}
      </div>

      <DeleteModal
        open={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, product: null })}
        onDeleted={() => fetchProducts()}
        product={deleteModal.product}
      />
    </div>
  );
}
