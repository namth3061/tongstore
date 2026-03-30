'use client';

import { useState, useEffect, useCallback } from 'react';
import { Plus, Pencil, Trash2, X, Loader2, Search, ShieldCheck, Shield } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';

function UserModal({ open, onClose, onSaved, user }) {
  const [form, setForm] = useState({ email: '', full_name: '', password: '', role: 'ADMIN', status: 'ACTIVE' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setError('');
      setLoading(false);
      setForm(user
        ? { email: user.email, full_name: user.full_name, password: '', role: user.role, status: user.status }
        : { email: '', full_name: '', password: '', role: 'ADMIN', status: 'ACTIVE' });
    }
  }, [open, user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = { email: form.email, full_name: form.full_name, role: form.role || 'ADMIN', status: form.status };
      if (!user) {
        if (!form.password) { setError('Mật khẩu là bắt buộc.'); setLoading(false); return; }
        payload.password = form.password;
      } else {
        if (form.password) payload.password = form.password;
        // remove email — not editable on update
        delete payload.email;
      }
      if (user) {
        await adminApi.updateUser(user.id, payload);
      } else {
        await adminApi.createUser(payload);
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
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${user ? 'bg-blue-50' : 'bg-[#00ab56]/10'}`}>
              {form.role === 'ADMIN'
                ? <ShieldCheck size={16} className="text-[#00ab56]" />
                : <Shield size={16} className="text-blue-500" />
              }
            </div>
            <div>
              <h2 className="font-bold text-gray-900">{user ? 'Sửa người dùng' : 'Thêm người dùng'}</h2>
              <p className="text-xs text-gray-400">{user ? 'Cập nhật thông tin tài khoản.' : 'Tạo tài khoản quản trị mới.'}</p>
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
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Email <span className="text-red-400">*</span></label>
            <input type="email" value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              required disabled={user}
              placeholder="admin@example.com"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all disabled:bg-gray-100 disabled:cursor-not-allowed" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">Họ tên <span className="text-red-400">*</span></label>
            <input type="text" value={form.full_name}
              onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))} required
              placeholder="Nguyễn Văn A"
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all" />
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-1.5">
              Mật khẩu {user ? '' : <span className="text-red-400">*</span>}
            </label>
            <input type="password" value={form.password}
              onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
              required={!user}
              placeholder={user ? 'Để trống nếu không đổi mật khẩu' : 'Nhập mật khẩu'}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Vai trò</label>
              <select value={form.role}
                onChange={e => setForm(p => ({ ...p, role: e.target.value }))}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all">
                <option value="USER">USER</option>
                <option value="ADMIN">ADMIN</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-1.5">Trạng thái</label>
              <select value={form.status}
                onChange={e => setForm(p => ({ ...p, status: e.target.value }))}
                className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all">
                <option value="ACTIVE">ACTIVE</option>
                <option value="INACTIVE">INACTIVE</option>
              </select>
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-gray-200 text-gray-600 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors">
              Hủy
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              {user ? 'Cập nhật' : 'Tạo mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteModal({ open, onClose, onDeleted, user }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (open) { setError(''); setLoading(false); } }, [open]);

  const handleDelete = async () => {
    setLoading(true);
    setError('');
    try {
      await adminApi.deleteUser(user.id);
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
          <h3 className="font-bold text-gray-900 text-lg mb-1">Xóa người dùng?</h3>
          <p className="text-sm text-gray-400">
            Tài khoản <span className="font-semibold text-gray-600">{user?.full_name}</span> sẽ bị vô hiệu hóa.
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

const ROLE_COLORS = {
  ADMIN: 'bg-purple-100 text-purple-700',
  USER: 'bg-blue-100 text-blue-700',
};
const STATUS_COLORS = {
  ACTIVE: 'bg-green-100 text-green-700',
  INACTIVE: 'bg-gray-100 text-gray-500',
};

function formatUserDate(value) {
  if (value == null || value === '') return '—';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

export default function AdminUsersPage() {
  const [users, setUsers] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [editModal, setEditModal] = useState({ open: false, user: null });
  const [deleteModal, setDeleteModal] = useState({ open: false, user: null });

  const fetchUsers = useCallback(async () => {
    try {
      const params = {};
      if (search) params.search = search;
      if (roleFilter) params.role = roleFilter;
      if (statusFilter) params.status = statusFilter;
      const data = await adminApi.getUsers(params);
      const items = data.users ?? data.data ?? (Array.isArray(data) ? data : []);
      setUsers(items);
      setTotal(data.total ?? items.length);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [search, roleFilter, statusFilter]);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  return (
    <div className="max-w-9xl mx-auto space-y-5">

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Người dùng</h1>
          <p className="text-gray-400 text-sm mt-0.5">{total} tài khoản</p>
        </div>
        <button onClick={() => setEditModal({ open: true, user: null })}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-bold hover:bg-[#009046] transition-all shadow-sm shadow-green-100 hover:-translate-y-0.5">
          <Plus size={18} /> Thêm người dùng
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Tìm theo tên hoặc email…"
            className="w-full pl-11 pr-4 py-3 rounded-2xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all shadow-sm" />
        </div>
        <select value={roleFilter} onChange={e => setRoleFilter(e.target.value)}
          className="px-4 py-3 rounded-2xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all shadow-sm">
          <option value="">Tất cả vai trò</option>
          <option value="ADMIN">ADMIN</option>
          <option value="USER">USER</option>
        </select>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
          className="px-4 py-3 rounded-2xl border border-gray-200 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-[#00ab56]/20 focus:border-[#00ab56] transition-all shadow-sm">
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">ACTIVE</option>
          <option value="INACTIVE">INACTIVE</option>
        </select>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center gap-3">
            <div className="w-10 h-10 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
            <p className="text-sm text-gray-400">Đang tải…</p>
          </div>
        ) : users.length === 0 ? (
          <div className="p-16 flex flex-col items-center gap-3">
            <div className="w-16 h-16 bg-gray-50 rounded-2xl flex items-center justify-center">
              <Shield size={28} className="text-gray-300" />
            </div>
            <p className="text-gray-400 font-medium">
              {search || roleFilter || statusFilter ? 'Không tìm thấy người dùng phù hợp.' : 'Chưa có tài khoản nào.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[700px]">
              <thead>
                <tr className="bg-gray-50/80">
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Người dùng</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Email</th>
                  <th className="px-6 py-3.5 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">Vai trò</th>
                  <th className="px-6 py-3.5 text-center text-xs font-semibold text-gray-400 uppercase tracking-wider">Trạng thái</th>
                  <th className="px-6 py-3.5 text-left text-xs font-semibold text-gray-400 uppercase tracking-wider">Ngày tạo</th>
                  <th className="px-6 py-3.5 text-right text-xs font-semibold text-gray-400 uppercase tracking-wider">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50">
                {users.map(u => (
                  <tr key={u.id} className="hover:bg-gray-50/60 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 bg-gradient-to-br from-[#00ab56] to-[#008a45] rounded-full flex items-center justify-center text-white text-xs font-bold flex-shrink-0">
                          {u.full_name?.[0]?.toUpperCase() ?? 'U'}
                        </div>
                        <span className="text-sm font-semibold text-gray-800">{u.full_name}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-500">{u.email}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex px-2.5 py-1 text-xs font-semibold rounded-full ${ROLE_COLORS[u.role] ?? 'bg-gray-100 text-gray-600'}`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span className={`inline-flex px-2.5 py-1 text-xs font-semibold rounded-full ${STATUS_COLORS[u.status] ?? 'bg-gray-100 text-gray-600'}`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-gray-400 whitespace-nowrap">
                      {formatUserDate(u.created_at)}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-60 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => setEditModal({ open: true, user: u })}
                          className="p-2 text-gray-400 hover:text-[#00ab56] hover:bg-green-50 rounded-lg transition-colors" title="Sửa">
                          <Pencil size={15} />
                        </button>
                        <button onClick={() => setDeleteModal({ open: true, user: u })}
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
        )}
      </div>

      <UserModal
        open={editModal.open}
        onClose={() => setEditModal({ open: false, user: null })}
        onSaved={fetchUsers}
        user={editModal.user}
      />
      <DeleteModal
        open={deleteModal.open}
        onClose={() => setDeleteModal({ open: false, user: null })}
        onDeleted={fetchUsers}
        user={deleteModal.user}
      />
    </div>
  );
}
