'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { Plus, Pencil, Trash2, X, Loader2, Search, Image, GripVertical, Upload } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';

function SlideModal({ open, onClose, onSaved, slide }) {
  const [form, setForm] = useState({
    image: '',
    title: '',
    subtitle: '',
    cta_text: '',
    cta_link: '',
    sort_order: 0,
    is_active: true,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = useRef(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (open) {
      setError('');
      setLoading(false);
      setForm(slide
        ? {
            image: slide.image || '',
            title: slide.title || '',
            subtitle: slide.subtitle || '',
            cta_text: slide.cta_text || '',
            cta_link: slide.cta_link || '',
            sort_order: slide.sort_order ?? 0,
            is_active: slide.is_active ?? true,
          }
        : {
            image: '',
            title: '',
            subtitle: '',
            cta_text: '',
            cta_link: '',
            sort_order: 0,
            is_active: true,
          });
    }
  }, [open, slide]);

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError('');
    try {
      const res = await adminApi.uploadProductMedia([file]);
      const url = res.urls?.[0] || res.url || res.data?.[0]?.url || '';
      if (url) {
        setForm(prev => ({ ...prev, image: url }));
      } else {
        setError('Tải ảnh thất bại.');
      }
    } catch (err) {
      setError(err.message || 'Tải ảnh thất bại.');
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (slide) {
        await adminApi.updateSlide(slide.id, form);
      } else {
        await adminApi.createSlide(form);
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err.message || 'Lưu thất bại.');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100 sticky top-0 bg-white rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${slide ? 'bg-blue-50' : 'bg-[#00ab56]/10'}`}>
              <Image size={16} className={slide ? 'text-blue-500' : 'text-[#00ab56]'} />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">{slide ? 'Sửa Slide' : 'Thêm Slide'}</h2>
              <p className="text-xs text-gray-400">{slide ? 'Cập nhật banner.' : 'Tạo banner mới cho trang chủ.'}</p>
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

          {/* Image Upload */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Hình ảnh <span className="text-red-400">*</span></label>
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0">
                {form.image ? (
                  <div className="relative w-24 h-24 rounded-xl overflow-hidden border border-gray-200">
                    <img src={form.image} alt="Preview" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={() => setForm(prev => ({ ...prev, image: '' }))}
                      className="absolute top-1 right-1 w-5 h-5 bg-black/60 text-white rounded-full flex items-center justify-center hover:bg-black/80 transition-colors"
                    >
                      <X size={10} />
                    </button>
                  </div>
                ) : (
                  <div className="w-24 h-24 rounded-xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center gap-1 bg-gray-50">
                    <Image size={20} className="text-gray-300" />
                    <span className="text-[10px] text-gray-300 text-center px-1">Chưa có ảnh</span>
                  </div>
                )}
              </div>
              <div className="flex-1">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex items-center gap-2 px-4 py-2.5 border border-gray-200 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors disabled:opacity-60"
                >
                  {uploading ? <Loader2 size={14} className="animate-spin" /> : <Upload size={14} />}
                  {uploading ? 'Đang tải…' : 'Chọn ảnh'}
                </button>
                <p className="text-xs text-gray-400 mt-1.5">PNG, JPG, WEBP tối đa 5MB</p>
              </div>
            </div>
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tiêu đề</label>
            <input
              type="text"
              value={form.title}
              onChange={e => setForm(prev => ({ ...prev, title: e.target.value }))}
              placeholder="Ví dụ: Khuyến mãi mùa hè"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all"
            />
          </div>

          {/* Subtitle */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Phụ đề</label>
            <input
              type="text"
              value={form.subtitle}
              onChange={e => setForm(prev => ({ ...prev, subtitle: e.target.value }))}
              placeholder="Ví dụ: Giảm đến 30% cho tất cả sản phẩm"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all"
            />
          </div>

          {/* CTA */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nút bấm</label>
              <input
                type="text"
                value={form.cta_text}
                onChange={e => setForm(prev => ({ ...prev, cta_text: e.target.value }))}
                placeholder="Ví dụ: Mua ngay"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Liên kết</label>
              <input
                type="text"
                value={form.cta_link}
                onChange={e => setForm(prev => ({ ...prev, cta_link: e.target.value }))}
                placeholder="/san-pham"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all"
              />
            </div>
          </div>

          {/* Sort Order */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Thứ tự</label>
              <input
                type="number"
                value={form.sort_order}
                onChange={e => setForm(prev => ({ ...prev, sort_order: parseInt(e.target.value) || 0 }))}
                min="0"
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all"
              />
            </div>
            <div className="flex items-end pb-3">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.is_active}
                  onChange={e => setForm(prev => ({ ...prev, is_active: e.target.checked }))}
                  className="w-4 h-4 rounded border-gray-300 text-[#00ab56] focus:ring-[#00ab56]"
                />
                <span className="text-sm font-medium text-gray-700">Hiển thị</span>
              </label>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors">
              Hủy
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              {slide ? 'Cập nhật' : 'Tạo mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteModal({ open, onClose, onDeleted, slide }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (open) { setError(''); setLoading(false); } }, [open]);

  const handleDelete = async () => {
    setLoading(true);
    setError('');
    try {
      await adminApi.deleteSlide(slide.id);
      onDeleted();
      onClose();
    } catch (err) {
      setError(err.message || 'Xóa thất bại.');
    } finally {
      setLoading(false);
    }
  };

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
        <div className="p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mx-auto mb-4">
            <Trash2 size={24} className="text-red-500" />
          </div>
          <h3 className="font-bold text-gray-900 text-lg mb-1">Xóa slide?</h3>
          <p className="text-sm text-gray-400">
            Slide <span className="font-semibold text-gray-600">"{slide?.title || slide?.image}"</span> sẽ bị xóa vĩnh viễn.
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

export default function AdminSlidesPage() {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editModal, setEditModal] = useState({ open: false, slide: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, slide: null });

  const fetchSlides = useCallback(async () => {
    try {
      const data = await adminApi.getSlides();
      setSlides(data.slides ?? data.data ?? (Array.isArray(data) ? data : []));
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchSlides(); }, [fetchSlides]);

  const filtered = slides.filter(s =>
    (s.title ?? '').toLowerCase().includes(search.toLowerCase()) ||
    (s.subtitle ?? '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-9xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Slide Banner</h1>
          <p className="text-gray-400 text-sm mt-0.5">{slides.length} banner</p>
        </div>
        <button onClick={() => setEditModal({ open: true, slide: null })}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] transition-all shadow-sm shadow-green-100 hover:-translate-y-0.5">
          <Plus size={18} /> Thêm Banner
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Tìm kiếm banner…"
          className="w-full pl-11 pr-4 py-3 rounded-2xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all shadow-sm" />
      </div>

      {/* Grid */}
      {loading ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden p-16 flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400">Đang tải…</p>
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden p-16 flex flex-col items-center gap-3">
          <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center">
            <Image size={28} className="text-gray-300" />
          </div>
          <p className="text-gray-400 font-medium">
            {search ? 'Không tìm thấy banner phù hợp.' : 'Chưa có banner nào.'}
          </p>
          {!search && (
            <button onClick={() => setEditModal({ open: true, slide: null })}
              className="text-sm text-[#00ab56] hover:underline font-medium">
              + Tạo banner đầu tiên
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((slide) => (
            <div key={slide.id} className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden group">
              {/* Image */}
              <div className="relative aspect-[16/7] bg-gray-100 overflow-hidden">
                {slide.image ? (
                  <img src={slide.image} alt={slide.title || 'Banner'} className="w-full h-full object-cover" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center gap-2">
                    <Image size={32} className="text-gray-300" />
                    <span className="text-xs text-gray-300">Chưa có ảnh</span>
                  </div>
                )}
                {/* Status badge */}
                {slide.is_active ? (
                  <span className="absolute top-2 left-2 px-2 py-0.5 bg-green-500 text-white text-[10px] font-bold rounded-full">Hiển thị</span>
                ) : (
                  <span className="absolute top-2 left-2 px-2 py-0.5 bg-gray-400 text-white text-[10px] font-bold rounded-full">Ẩn</span>
                )}
                {/* Order badge */}
                <div className="absolute top-2 right-2 px-2 py-0.5 bg-black/40 text-white text-[10px] font-bold rounded-full flex items-center gap-1">
                  <GripVertical size={10} />
                  #{slide.sort_order ?? 0}
                </div>
              </div>

              {/* Info */}
              <div className="p-4">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-gray-800 truncate">{slide.title || '(Không có tiêu đề)'}</p>
                    <p className="text-xs text-gray-400 truncate mt-0.5">{slide.subtitle || '(Không có phụ đề)'}</p>
                  </div>
                </div>
                {slide.cta_text && (
                  <div className="mt-2">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-[#00ab56]/10 text-[#00ab56] text-xs font-medium rounded-full">
                      {slide.cta_text}
                      {slide.cta_link && <span className="opacity-60"> →</span>}
                    </span>
                  </div>
                )}

                {/* Actions */}
                <div className="flex items-center gap-1 mt-3 pt-3 border-t border-gray-50">
                  <button
                    onClick={() => setEditModal({ open: true, slide })}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 text-gray-400 hover:text-blue-500 hover:bg-blue-50 rounded-lg transition-colors text-xs font-medium"
                  >
                    <Pencil size={13} /> Sửa
                  </button>
                  <button
                    onClick={() => setDeleteModal({ open: true, slide })}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors text-xs font-medium"
                  >
                    <Trash2 size={13} /> Xóa
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <SlideModal
        open={editModal.open}
        onClose={() => setEditModal({ open: false, slide: null })}
        onSaved={fetchSlides}
        slide={editModal.slide}
      />
      <DeleteModal
        open={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, slide: null })}
        onDeleted={fetchSlides}
        slide={deleteModal.slide}
      />
    </div>
  );
}
