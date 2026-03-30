import React, { useState, useEffect } from 'react';
import { Trash2, Loader2 } from 'lucide-react';
import { adminApi } from '@/lib/adminApi';

function DeleteModal({ open, onClose, onDeleted, customer }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { if (open) { setError(''); setLoading(false); } }, [open]);

  const handleDelete = async () => {
    setLoading(true);
    setError('');
    try {
      await adminApi.adminDeleteCustomer(customer.id);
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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-sm mx-4">
        <div className="p-6 text-center">
          <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
            <Trash2 size={24} className="text-red-500" />
          </div>
          <h3 className="font-semibold text-gray-900 mb-2">Xóa khách hàng?</h3>
          <p className="text-sm text-gray-500">
            Khách hàng <strong>{customer?.full_name}</strong> sẽ bị xóa vĩnh viễn.
          </p>
          {error && <div className="mt-3 px-4 py-2.5 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm text-left">{error}</div>}
        </div>
        <div className="flex gap-3 px-6 pb-6">
          <button onClick={onClose} className="flex-1 py-2.5 border border-gray-300 text-gray-700 rounded-xl text-sm font-medium hover:bg-gray-50">Hủy</button>
          <button onClick={handleDelete} disabled={loading}
            className="flex-1 py-2.5 bg-red-500 text-white rounded-xl text-sm font-semibold hover:bg-red-600 disabled:opacity-60 flex items-center justify-center gap-2">
            {loading && <Loader2 size={14} className="animate-spin" />}Xóa
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteModal;