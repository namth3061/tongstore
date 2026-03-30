import React from 'react';
import { Plus, Loader2 } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';

function CustomerModal({ open, onClose, onSaved, customer }) {
  const customerId = customer?.id ?? customer?.customer_id ?? null;
  const [form, setForm] = React.useState({ email: '', full_name: '', password: '', phone: '', address: '' });
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState('');

  React.useEffect(() => {
    if (open) {
      setError('');
      setLoading(false);
      setForm(
        customer
          ? { email: customer.email, full_name: customer.full_name, password: '', phone: customer.phone || '', address: customer.address || '' }
          : { email: '', full_name: '', password: '', phone: '', address: '' }
      );
    }
  }, [open, customer]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      if (!customer) {
        if (!form.password) { setError('Mật khẩu là bắt buộc.'); setLoading(false); return; }
        const digits = String(form.phone || '').replace(/\D/g, '');
        if (digits.length < 9) { setError('Số điện thoại không hợp lệ.'); setLoading(false); return; }
        await adminApi.adminCreateCustomer({
          full_name: form.full_name,
          phone: form.phone.trim(),
          password: form.password,
          email: form.email.trim() || null,
          address: form.address || null,
        });
      } else if (customer) {
        if (!customerId) {
          setError('Không tìm thấy ID khách hàng. Vui lòng tải lại trang.');
          setLoading(false);
          return;
        }
        await adminApi.adminUpdateCustomer(customerId, {
          full_name: form.full_name,
          phone: form.phone.trim() || null,
          email: form.email.trim() || null,
          address: form.address || null,
        });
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md mx-4">
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">{customer ? 'Sửa khách hàng' : 'Thêm khách hàng'}</h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <svg width="20" height="20" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">{error}</div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Họ tên *</label>
            <input type="text" value={form.full_name}
              onChange={e => setForm(p => ({ ...p, full_name: e.target.value }))} required
              placeholder="Nguyễn Văn A"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Số điện thoại *</label>
            <input type="tel" value={form.phone}
              onChange={e => setForm(p => ({ ...p, phone: e.target.value }))}
              required
              placeholder="0901234567"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
          </div>
          {!customer && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Mật khẩu *</label>
              <input type="password" value={form.password}
                onChange={e => setForm(p => ({ ...p, password: e.target.value }))} required
                placeholder="••••••••"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
            </div>
          )}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Email <span className="text-gray-400 font-normal">(tuỳ chọn)</span></label>
            <input type="email" value={form.email}
              onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
              placeholder="user@example.com"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Địa chỉ</label>
            <input type="text" value={form.address}
              onChange={e => setForm(p => ({ ...p, address: e.target.value }))}
              placeholder="123 Đường ABC, Quận 1, TP.HCM"
              className="w-full px-4 py-2.5 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#00ab56]" />
          </div>
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose}
              className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50 transition-colors">
              Hủy
            </button>
            <button type="submit" disabled={loading}
              className="flex-1 py-2.5 bg-[#00ab56] text-white rounded-xl text-sm font-semibold hover:bg-[#009046] disabled:opacity-60 transition-colors flex items-center justify-center gap-2">
              {loading && <Loader2 size={14} className="animate-spin" />}
              {customer ? 'Cập nhật' : 'Tạo mới'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CustomerModal;