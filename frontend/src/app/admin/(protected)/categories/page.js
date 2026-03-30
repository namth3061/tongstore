'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, X, Loader2, Search, Layers } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';

function CategoryModal({ open, onClose, onSaved, category }) {
  const [form,   setForm]   = useState({ name: '', slug: '', title: '' });
  const [loading, setLoading] = useState(false);
  const [error,  setError]  = useState('');

  useEffect(() => {
    if (open) {
      setError(''); setLoading(false);
      setForm(category
        ? { name: category.name, slug: category.slug, title: category.title }
        : { name: '', slug: '', title: '' });
    }
  }, [open, category]);

  const handleNameChange = (e) => {
    const name = e.target.value;
    const slug = name.toLowerCase().replace(/\s+/g, '-').replace(/[^a-z0-9-]/g, '');
    setForm(prev => ({ ...prev, name, slug: category ? prev.slug : slug }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault(); setLoading(true); setError('');
    try {
      category
        ? await adminApi.updateCategory(category.id, form)
        : await adminApi.createCategory(form);
      onSaved(); onClose();
    } catch (err) { setError(err.message || 'Lưu thất bại.'); }
    finally { setLoading(false); }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${category ? 'bg-blue-50' : 'bg-[#00ab56]/10'}`}>
              <Layers size={16} className={category ? 'text-blue-500' : 'text-[#00ab56]'} />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">{category ? 'Sửa danh mục' : 'Thêm danh mục'}</h2>
              <p className="text-xs text-gray-400">{category ? 'Cập nhật thông tin danh mục.' : 'Tạo danh mục sản phẩm mới.'}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={18} />
          </button>
        </div>
        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm flex items-center gap-2">
              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {error}
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tên danh mục <span className="text-red-400">*</span></label>
            <input type="text" value={form.name} onChange={handleNameChange} required
              placeholder="Ví dụ: Giày"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Slug <span className="text-red-400">*</span></label>
            <input type="text" value={form.slug}
              onChange={e => setForm(prev => ({ ...prev, slug: e.target.value }))} required
              placeholder="ví-dụ-giày"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tiêu đề hiển thị <span className="text-red-400">*</span></label>
            <input type="text" value={form.title}
              onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))} required
              placeholder="Ví dụ: Giày dép cao cấp"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors">
              Hủy
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              {category ? 'Cập nhật' : 'Tạo mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteModal({ open, onClose, onDeleted, category }) {
  const [loading, setLoading] = useState(false);
  const [error,  setError]  = useState('');

  useEffect(() => { if (open) { setError(''); setLoading(false); } }, [open]);

  const handleDelete = async () => {
    setLoading(true); setError('');
    try { await adminApi.deleteCategory(category.id); onDeleted(); onClose(); }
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
          <h3 className="font-bold text-gray-900 text-lg mb-1">Xóa danh mục?</h3>
          <p className="text-sm text-gray-400">
            <span className="font-semibold text-gray-600">{category?.name}</span> sẽ bị xóa vĩnh viễn.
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

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState('');
  const [editModal,  setEditModal]  = useState({ open: false, category: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, category: null });

  const fetchCategories = useCallback(async () => {
    try {
      const data = await adminApi.getCategories();
      setCategories(data.categories ?? data.data ?? (Array.isArray(data) ? data : []));
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchCategories(); }, [fetchCategories]);

  const filtered = categories.filter(c =>
    (c.name ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (c.title ?? '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-9xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Danh mục</h1>
          <p className="text-gray-400 text-sm mt-0.5">{categories.length} danh mục</p>
        </div>
        <button onClick={() => setEditModal({ open: true, category: null })}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] transition-all shadow-sm shadow-green-100 hover:-translate-y-0.5">
          <Plus size={18} /> Thêm danh mục
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Tìm kiếm danh mục…"
          className="w-full pl-11 pr-4 py-3 rounded-2xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all shadow-sm" />
      </div>

      {/* Grid */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-gray-400">Đang tải…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-16 flex flex-col items-center gap-3">
            <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center">
              <Layers size={28} className="text-gray-300" />
            </div>
            <p className="text-gray-400 font-medium">
              {search ? 'Không tìm thấy danh mục phù hợp.' : 'Chưa có danh mục nào.'}
            </p>
            {!search && (
              <button onClick={() => setEditModal({ open: true, category: null })}
                className="text-sm text-[#00ab56] hover:underline font-medium">
                + Tạo danh mục đầu tiên
              </button>
            )}
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50/80">
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Tên</th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Slug</th>
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Tiêu đề</th>
                <th className="px-6 py-3.5 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map((cat) => (
                <tr key={cat.id} className="hover:bg-gray-50/60 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-[#00ab56]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Layers size={14} className="text-[#00ab56]" />
                      </div>
                      <span className="text-sm font-semibold text-gray-800">{cat.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-400 font-mono">{cat.slug}</td>
                  <td className="px-6 py-4 text-sm text-gray-500">{cat.title}</td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setEditModal({ open: true, category: cat })}
                        className="p-2 text-gray-400 hover:text-[#00ab56] hover:bg-green-50 rounded-lg transition-colors" title="Sửa">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => setDeleteModal({ open: true, category: cat })}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Xóa">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <CategoryModal
        open={editModal.open}
        onClose={() => setEditModal({ open: false, category: null })}
        onSaved={fetchCategories}
        category={editModal.category}
      />
      <DeleteModal
        open={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, category: null })}
        onDeleted={fetchCategories}
        category={deleteModal.category}
      />
    </div>
  );
}
