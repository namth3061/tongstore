'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Pencil, Trash2, X, Loader2, Search, Layers, Images, Upload } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';

const MEDIA_PAGE_SIZE = 100; // the backend caps one page of media at 100

function isAllowedImageUrl(url) {
  return /^https?:\/\//i.test(url) || (url.startsWith('/') && !url.startsWith('//'));
}

function CategoryAlbumModal({ open, onClose, onChanged, category }) {
  const categoryId = category?.id;
  const [media,     setMedia]     = useState([]);
  const [loading,   setLoading]   = useState(false);
  const [url,       setUrl]       = useState('');
  const [altText,   setAltText]   = useState('');
  const [adding,    setAdding]    = useState(false);
  const [uploading, setUploading] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error,     setError]     = useState('');
  const fileInputRef = useRef(null);
  const latestLoadRef = useRef(0);

  const loadMedia = useCallback(async () => {
    const loadId = ++latestLoadRef.current;
    const items = [];
    let page = 1;
    let totalPages = 1;
    do {
      const res = await adminApi.getCategoryMedia(categoryId, { page, limit: MEDIA_PAGE_SIZE });
      items.push(...res.data);
      totalPages = res.total_pages ?? 1;
      page += 1;
    } while (page <= totalPages);
    // Switching category mid-load must not paint the previous category's photos.
    if (loadId === latestLoadRef.current) setMedia(items);
  }, [categoryId]);

  useEffect(() => {
    if (!open || !categoryId) return;
    setError(''); setUrl(''); setAltText(''); setMedia([]); setLoading(true);
    const loadId = latestLoadRef.current + 1;
    loadMedia()
      .catch(err => setError(err.message || 'Không tải được album.'))
      .finally(() => { if (loadId === latestLoadRef.current) setLoading(false); });
  }, [open, categoryId, loadMedia]);

  const handleAddUrl = async (e) => {
    e.preventDefault();
    const trimmed = url.trim();
    if (!isAllowedImageUrl(trimmed)) {
      setError('URL ảnh phải bắt đầu bằng http://, https:// hoặc /.');
      return;
    }
    setAdding(true); setError('');
    try {
      await adminApi.createCategoryMedia(categoryId, { url: trimmed, alt_text: altText.trim() || null });
      setUrl(''); setAltText('');
      await loadMedia();
      onChanged();
    } catch (err) { setError(err.message || 'Thêm ảnh thất bại.'); }
    finally { setAdding(false); }
  };

  const handleFiles = async (e) => {
    const picked = Array.from(e.target.files || []);
    e.target.value = '';
    if (!picked.length) return;
    const images = picked.filter(f => (f.type || '').startsWith('image/'));
    if (images.length !== picked.length) {
      setError('Chỉ hỗ trợ file ảnh.');
      return;
    }
    setUploading(true); setError('');
    try {
      const res = await adminApi.uploadProductMedia(images);
      // One at a time: the backend appends at max(position) + 1, so parallel creates could tie.
      for (const file of res.files) {
        await adminApi.createCategoryMedia(categoryId, { url: file.url, alt_text: null });
      }
    } catch (err) { setError(err.message || 'Upload ảnh thất bại.'); }
    finally {
      // Refresh even after a failure: part of the batch may already be saved.
      await loadMedia().catch(() => {});
      onChanged();
      setUploading(false);
    }
  };

  const handleDelete = async (item) => {
    if (!window.confirm('Xóa ảnh này khỏi album?')) return;
    setDeletingId(item.id); setError('');
    try {
      await adminApi.deleteCategoryMedia(categoryId, item.id);
      setMedia(prev => prev.filter(m => m.id !== item.id));
      onChanged();
    } catch (err) { setError(err.message || 'Xóa ảnh thất bại.'); }
    finally { setDeletingId(null); }
  };

  if (!open) return null;
  const busy = adding || uploading;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-[#00ab56]/10">
              <Images size={16} className="text-[#00ab56]" />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">Album ảnh</h2>
              <p className="text-xs text-gray-400">{category?.name} · {media.length} ảnh</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-4 overflow-y-auto">
          {error && (
            <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">{error}</div>
          )}

          {/* Add image */}
          <form onSubmit={handleAddUrl} className="flex flex-col sm:flex-row gap-2">
            <input type="text" value={url} onChange={e => setUrl(e.target.value)} required maxLength={500}
              placeholder="URL ảnh, ví dụ: https://…/anh.jpg"
              className="flex-1 min-w-0 px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all" />
            <input type="text" value={altText} onChange={e => setAltText(e.target.value)} maxLength={255}
              placeholder="Mô tả ảnh (không bắt buộc)"
              className="sm:w-52 px-4 py-2.5 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all" />
            <button type="submit" disabled={busy}
              className="px-4 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
              {adding ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              Thêm
            </button>
            <button type="button" disabled={busy} onClick={() => fileInputRef.current?.click()}
              className="px-4 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50 disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
              {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
              Tải lên
            </button>
            <input ref={fileInputRef} type="file" accept="image/*" multiple onChange={handleFiles} className="hidden" />
          </form>

          {/* Gallery */}
          {loading ? (
            <div className="py-12 flex justify-center">
              <Loader2 size={24} className="animate-spin text-[#00ab56]" />
            </div>
          ) : media.length === 0 ? (
            <div className="py-12 flex flex-col items-center gap-3">
              <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center">
                <Images size={28} className="text-gray-300" />
              </div>
              <p className="text-gray-400 font-medium text-sm">Chưa có ảnh nào trong album.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {media.map(item => (
                <div key={item.id} className="relative group/photo aspect-square rounded-xl overflow-hidden border border-gray-100 bg-gray-50">
                  <img src={item.url} alt={item.alt_text || category?.name || ''} className="w-full h-full object-cover" />
                  <button type="button" onClick={() => handleDelete(item)} disabled={deletingId === item.id}
                    title="Xóa ảnh" aria-label="Xóa ảnh"
                    className="absolute top-2 right-2 p-1.5 bg-white/90 text-red-500 rounded-lg shadow-sm hover:bg-red-50 disabled:opacity-60 transition-colors">
                    {deletingId === item.id ? <Loader2 size={14} className="animate-spin" /> : <Trash2 size={14} />}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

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
  const [albumModal,  setAlbumModal]  = useState({ open: false, category: null });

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
                      <button onClick={() => setAlbumModal({ open: true, category: cat })}
                        className="flex items-center gap-1.5 px-2.5 py-2 text-xs font-medium text-gray-500 hover:text-[#00ab56] hover:bg-green-50 rounded-lg transition-colors" title="Album ảnh">
                        <Images size={15} />
                        Album ảnh{cat.media?.length ? ` (${cat.media.length})` : ''}
                      </button>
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
      <CategoryAlbumModal
        open={albumModal.open}
        onClose={() => setAlbumModal({ open: false, category: null })}
        onChanged={fetchCategories}
        category={albumModal.category}
      />
    </div>
  );
}
