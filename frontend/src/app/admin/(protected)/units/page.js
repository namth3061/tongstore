'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, X, Loader2, Search, Scale } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';

function UnitModal({ open, onClose, onSaved, unit }) {
  const [form, setForm] = useState({ name: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setError('');
      setLoading(false);
      setForm(unit ? { name: unit.name } : { name: '' });
    }
  }, [open, unit]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (unit) {
        await adminApi.updateUnit(unit.id, { name: form.name });
      } else {
        await adminApi.createUnit({ name: form.name });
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
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${unit ? 'bg-blue-50' : 'bg-[#00ab56]/10'}`}>
              <Scale size={16} className={unit ? 'text-blue-500' : 'text-[#00ab56]'} />
            </div>
            <div>
              <h2 className="font-bold text-gray-900">{unit ? 'Sửa đơn vị' : 'Thêm đơn vị'}</h2>
              <p className="text-xs text-gray-400">{unit ? 'Cập nhật tên đơn vị.' : 'Tạo đơn vị tính mới.'}</p>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={18} />
          </button>
        </div>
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
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Tên đơn vị <span className="text-red-400">*</span></label>
            <input type="text" value={form.name}
              onChange={e => setForm({ name: e.target.value })} required
              placeholder="Ví dụ: Thùng, Chai, Hộp"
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
              {unit ? 'Cập nhật' : 'Tạo mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteModal({ open, onClose, onDeleted, unit }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (open) { setError(''); setLoading(false); } }, [open]);

  const handleDelete = async () => {
    setLoading(true);
    setError('');
    try {
      await adminApi.deleteUnit(unit.id);
      onDeleted();
      onClose();
    } catch (err) {
      setError(err.message || 'Không thể xóa: đơn vị đang được sử dụng bởi sản phẩm.');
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
          <h3 className="font-bold text-gray-900 text-lg mb-1">Xóa đơn vị?</h3>
          <p className="text-sm text-gray-400">
            Đơn vị <span className="font-semibold text-gray-600">{unit?.name}</span> sẽ bị xóa.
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

export default function AdminUnitsPage() {
  const [units, setUnits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [editModal, setEditModal] = useState({ open: false, unit: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, unit: null });

  const fetchUnits = useCallback(async () => {
    try {
      const data = await adminApi.getUnits();
      setUnits(data.units ?? data.data ?? (Array.isArray(data) ? data : []));
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchUnits(); }, [fetchUnits]);

  const filtered = units.filter(u =>
    u.name?.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="max-w-9xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Đơn vị tính</h1>
          <p className="text-gray-400 text-sm mt-0.5">{units.length} đơn vị</p>
        </div>
        <button onClick={() => setEditModal({ open: true, unit: null })}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] transition-all shadow-sm shadow-green-100 hover:-translate-y-0.5">
          <Plus size={18} /> Thêm đơn vị
        </button>
      </div>

      {/* Search */}
      <div className="relative">
        <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Tìm kiếm đơn vị…"
          className="w-full pl-11 pr-4 py-3 rounded-2xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all shadow-sm" />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-gray-400">Đang tải…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-16 flex flex-col items-center gap-3">
            <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center">
              <Scale size={28} className="text-gray-300" />
            </div>
            <p className="text-gray-400 font-medium">
              {search ? 'Không tìm thấy đơn vị phù hợp.' : 'Chưa có đơn vị nào.'}
            </p>
            {!search && (
              <button onClick={() => setEditModal({ open: true, unit: null })}
                className="text-sm text-[#00ab56] hover:underline font-medium">
                + Tạo đơn vị đầu tiên
              </button>
            )}
          </div>
        ) : (
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50/80">
                <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Tên đơn vị</th>
                <th className="px-6 py-3.5 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">Số sản phẩm liên kết</th>
                <th className="px-6 py-3.5 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filtered.map(u => (
                <tr key={u.id} className="hover:bg-gray-50/60 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-orange-50 rounded-lg flex items-center justify-center flex-shrink-0">
                        <Scale size={14} className="text-orange-500" />
                      </div>
                      <span className="text-sm font-semibold text-gray-800">{u.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-center">
                    <span className={`inline-flex px-2.5 py-1 text-xs font-semibold rounded-full ${
                      (u.product_count ?? 0) > 0
                        ? 'bg-blue-50 text-blue-600'
                        : 'bg-gray-50 text-gray-400'
                    }`}>
                      {u.product_count ?? 0} sản phẩm
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex items-center justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => setEditModal({ open: true, unit: u })}
                        className="p-2 text-gray-400 hover:text-[#00ab56] hover:bg-green-50 rounded-lg transition-colors" title="Sửa">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => setDeleteModal({ open: true, unit: u })}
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

      <UnitModal
        open={editModal.open}
        onClose={() => setEditModal({ open: false, unit: null })}
        onSaved={fetchUnits}
        unit={editModal.unit}
      />
      <DeleteModal
        open={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, unit: null })}
        onDeleted={fetchUnits}
        unit={deleteModal.unit}
      />
    </div>
  );
}
