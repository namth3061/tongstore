'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, Eye, Loader2, Search } from 'lucide-react';
import Link from 'next/link';
import { adminApi } from '@/lib/adminApi';
import CustomerModal from '@/presentation/components/admin/CustomerModal';
import DeleteModal from '@/presentation/components/admin/DeleteModal';

export default function AdminCustomersPage() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [editModal, setEditModal] = useState({ open: false, customer: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, customer: null });

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await adminApi.getCustomers();
      const raw =
        data.customers ??
        data.items ??
        data.data ??
        (Array.isArray(data) ? data : []);
      const normalized = (Array.isArray(raw) ? raw : []).map((c) => ({
        ...c,
        id: c?.id ?? c?.customer_id ?? null,
      }));
      setCustomers(normalized.filter((c) => c.id));
    } catch (err) {
      console.error('[AdminCustomersPage] getCustomers failed:', err);
      setCustomers([]);
      setError(err?.message || 'Không thể tải danh sách khách hàng. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchCustomers(); }, [fetchCustomers]);

  const filtered = customers.filter(c => {
    const q = search.toLowerCase();
    return (
      (c.full_name || '').toLowerCase().includes(q) ||
      (c.email || '').toLowerCase().includes(q) ||
      (c.phone || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="max-w-9xl mx-auto">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Khách hàng</h1>
          <p className="text-gray-500 text-sm mt-1">{customers.length} khách hàng</p>
        </div>
        <button onClick={() => setEditModal({ open: true, customer: null })}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-semibold hover:bg-[#009046] transition-colors shadow-sm">
          <Plus size={18} /> Thêm khách hàng
        </button>
      </div>

      {error && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
          {error}
        </div>
      )}

      {/* Search */}
      <div className="mb-4 relative">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
        <input type="text" value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Tìm theo tên, SĐT hoặc email..."
          className="w-full pl-10 pr-4 py-2.5 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56] focus:border-transparent bg-white" />
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center"><div className="w-8 h-8 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" /></div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center text-gray-400 text-sm">
            {search ? 'Không tìm thấy khách hàng phù hợp.' : 'Chưa có khách hàng nào.'}
          </div>
        ) : (
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Họ tên</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Số điện thoại</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Email</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Địa chỉ</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Vai trò</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Trạng thái</th>
                <th className="px-6 py-3 text-left text-xs font-semibold text-gray-500 uppercase">Ngày tạo</th>
                <th className="px-6 py-3 text-right text-xs font-semibold text-gray-500 uppercase">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.map(c => (
                <tr key={c.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-3.5 text-sm font-medium text-gray-900">{c.full_name}</td>
                  <td className="px-6 py-3.5 text-sm text-gray-500">{c.phone || '—'}</td>
                  <td className="px-6 py-3.5 text-sm text-gray-500">{c.email || '—'}</td>
                  <td className="px-6 py-3.5 text-sm text-gray-500 max-w-xs truncate">{c.address || '—'}</td>
                  <td className="px-6 py-3.5">
                    <span className={`inline-flex px-2.5 py-1 text-xs font-semibold rounded-full ${
                      c.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
                    }`}>
                      {c.role}
                    </span>
                  </td>
                  <td className="px-6 py-3.5">
                    <span className={`inline-flex px-2.5 py-1 text-xs font-semibold rounded-full ${
                      c.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
                    }`}>
                      {c.status}
                    </span>
                  </td>
                  <td className="px-6 py-3.5 text-sm text-gray-500">
                    {c.created_at ? new Date(c.created_at).toLocaleDateString('vi-VN') : '—'}
                  </td>
                  <td className="px-6 py-3.5 text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Link href={`/admin/customers/${c.id}`}
                        className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" title="Chi tiết">
                        <Eye size={16} />
                      </Link>
                      <button onClick={() => setEditModal({ open: true, customer: c })}
                        className="p-2 text-gray-400 hover:text-[#00ab56] hover:bg-green-50 rounded-lg transition-colors" title="Sửa">
                        <Pencil size={16} />
                      </button>
                      <button onClick={() => setDeleteModal({ open: true, customer: c })}
                        className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors" title="Xóa">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <CustomerModal
        open={editModal.open}
        onClose={() => setEditModal({ open: false, customer: null })}
        onSaved={fetchCustomers}
        customer={editModal.customer}
      />
      <DeleteModal
        open={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, customer: null })}
        onDeleted={fetchCustomers}
        customer={deleteModal.customer}
      />
    </div>
  );
}
