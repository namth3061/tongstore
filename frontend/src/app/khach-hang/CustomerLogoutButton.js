'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { useAuth } from '@/presentation/contexts/AuthContext';

export default function CustomerLogoutButton({ className = '' }) {
  const router = useRouter();
  const { signOut } = useAuth();
  const [busy, setBusy] = useState(false);

  const handleLogout = async () => {
    setBusy(true);
    try {
      await signOut();
      router.push('/');
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleLogout}
      disabled={busy}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl text-sm font-semibold border border-gray-200/80 bg-white text-gray-600 hover:bg-red-50 hover:text-red-600 hover:border-red-200/80 active:scale-[0.98] transition-all duration-200 disabled:opacity-60 disabled:active:scale-100 ${className}`}
    >
      <LogOut size={16} className="flex-shrink-0" aria-hidden />
      {busy ? 'Đang thoát…' : 'Đăng xuất'}
    </button>
  );
}
