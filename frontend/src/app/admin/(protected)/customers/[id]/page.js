'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Loader2, Pencil, Trash2 } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';

const CAN_DELETE_STATUSES = ['cancelled', 'pending', 'ordering'];

export default function CustomerDetailPage() {
  const { id } = useParams();
  const router = useRouter();
  const [customer, setCustomer] = useState(null);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [editModal, setEditModal] = useState(false);
  const [editForm, setEditForm] = useState({ full_name: '', phone: '', address: '', status: 'active' });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');

  const normalizeCustomer = (payload) => {
    if (!payload || typeof payload !== 'object') return null;
    return payload.data && typeof payload.data === 'object' ? payload.data : payload;
  };

  useEffect(() => {
    Promise.all([
      adminApi.adminGetCustomer(id),
    ]).then(([cust]) => {
      const normalizedCustomer = normalizeCustomer(cust);
      setCustomer(normalizedCustomer);
      setEditForm({
        full_name: normalizedCustomer?.full_name ?? '',
        phone: normalizedCustomer?.phone ?? '',
        address: normalizedCustomer?.address ?? '',
        status: normalizedCustomer?.status ?? 'active'
      });
    }).catch(() => {}).finally(() => setLoading(false));
  }, [id]);

  const handleEditSave = async () => {
    setEditLoading(true);
    setEditError('');
    try {
      const updated = await adminApi.adminUpdateCustomer(id, {
        full_name: editForm.full_name,
        phone: editForm.phone || null,
        address: editForm.address || null,
        status: editForm.status
      });
      const updatedCustomer = normalizeCustomer(updated);
      setCustomer(prev => ({ ...prev, ...updatedCustomer }));
      setEditModal(false);
    } catch (err) {
      setEditError(err.message);
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!confirm('Xóa khách hàng này?')) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await adminApi.adminDeleteCustomer(id);
      router.push('/admin/customers');
    } catch (err) {
      setDeleteError(err.message);
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="w-8 h-8 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (!customer) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 mb-4">Không tìm thấy khách hàng.</p>
        <button onClick={() => router.push('/admin/customers')} className="px-6 py-2 bg-[#00ab56] text-white rounded-xl">Quay lại</button>
      </div>
    );
  }

  const totalOrders = customer?.order_count ?? 0;
  const hasOrders = totalOrders > 0;

  return (
    <div className="max-w-9xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <button onClick={() => router.push('/admin/customers')} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
          <ArrowLeft size={20} className="text-gray-500" />
        </button>
        <div className="flex-1">
          <h1 className="text-xl font-bold text-gray-900">{customer.full_name}</h1>
          <p className="text-sm text-gray-500">{customer.phone || '—'}{customer.email ? ` · ${customer.email}` : ''}</p>
        </div>
        <div className="flex items-center gap-2">
          <span className={`inline-flex px-3 py-1.5 text-sm font-semibold rounded-full ${
            customer.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-blue-100 text-blue-700'
          }`}>
            {customer.role}
          </span>
          <span className={`inline-flex px-3 py-1.5 text-sm font-semibold rounded-full ${
            customer.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
          }`}>
            {customer.status}
          </span>
        </div>
      </div>

      {deleteError && (
        <div className="mb-4 px-4 py-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">{deleteError}</div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        {/* Info card */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-gray-900">Thông tin tài khoản</h2>
            <button onClick={() => setEditModal(true)}
              className="p-2 text-gray-400 hover:text-[#00ab56] hover:bg-green-50 rounded-lg transition-colors">
              <Pencil size={16} />
            </button>
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Họ tên:</span>
              <span className="font-medium">{customer.full_name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Email:</span>
              <span>{customer.email}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Vai trò:</span>
              <span className="font-medium">{customer.role}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Trạng thái:</span>
              <span>{customer.status}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Số điện thoại:</span>
              <span>{customer.phone || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Địa chỉ:</span>
              <span className="text-right max-w-[60%] break-words">{customer.address || '—'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Ngày tạo:</span>
              <span>{customer.created_at ? new Date(customer.created_at).toLocaleDateString('vi-VN') : '—'}</span>
            </div>
          </div>
        </div>

        {/* Order stats */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
          <h2 className="font-semibold text-gray-900 mb-3">Đơn hàng</h2>
          <p className="text-3xl font-bold text-[#00ab56] mb-1">{totalOrders}</p>
          <p className="text-sm text-gray-500">đơn hàng đã đặt</p>
        </div>
      </div>

      {/* Delete */}
      <div className="bg-white rounded-2xl shadow-sm border border-red-100 p-5">
        <h2 className="font-semibold text-red-600 mb-2">Xóa khách hàng</h2>
        <p className="text-sm text-gray-500 mb-4">
          {hasOrders
            ? `Khách hàng có ${totalOrders} đơn hàng. Không thể xóa khi còn đơn hàng.`
            : 'Xóa khách hàng sẽ xóa vĩnh viễn tài khoản này.'}
        </p>
        <button
          onClick={handleDelete}
          disabled={deleting || hasOrders}
          className="flex items-center gap-2 px-5 py-2.5 bg-red-500 text-white rounded-xl text-sm font-semibold hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          {deleting && <Loader2 size={14} className="animate-spin" />}
          <Trash2 size={16} />
          Xóa khách hàng
        </button>
      </div>

      {/* Edit modal */}
      {editModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4 p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Sửa khách hàng</h3>
            {editError && <div className="mb-3 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">{editError}</div>}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Họ tên *</label>
                <input type="text" value={editForm.full_name}
                  onChange={e => setEditForm(p => ({ ...p, full_name: e.target.value }))} required
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại</label>
                <input type="tel" value={editForm.phone}
                  onChange={e => setEditForm(p => ({ ...p, phone: e.target.value }))}
                  placeholder="0901234567"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Địa chỉ</label>
                <input type="text" value={editForm.address}
                  onChange={e => setEditForm(p => ({ ...p, address: e.target.value }))}
                  placeholder="123 Đường ABC, Quận 1, TP.HCM"
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Trạng thái</label>
                <select value={editForm.status}
                  onChange={e => setEditForm(p => ({ ...p, status: e.target.value }))}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]">
                  <option value="active">Hoạt động</option>
                  <option value="inactive">Không hoạt động</option>
                </select>
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <button onClick={() => setEditModal(false)}
                className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50">
                Hủy
              </button>
              <button onClick={handleEditSave} disabled={editLoading}
                className="flex-1 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-semibold hover:bg-[#009046] disabled:opacity-60 flex items-center justify-center gap-2">
                {editLoading && <Loader2 size={14} className="animate-spin" />}Lưu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
