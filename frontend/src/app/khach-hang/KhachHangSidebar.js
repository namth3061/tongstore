'use client';

import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { KHACH_HANG_NAV } from '@/app/khach-hang/khachHangNav';
import CustomerLogoutButton from '@/app/khach-hang/CustomerLogoutButton';

/** Desktop sidebar — hidden on small screens (mobile uses KhachHangTabBar). Width follows parent grid column. */
export default function KhachHangSidebar({ activeId }) {
  return (
    <aside className="hidden md:block w-full min-w-0">
      <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-sm shadow-gray-200/30 overflow-hidden ring-1 ring-black/[0.03] sticky top-[150px] lg:top-[160px] flex flex-col">
        <div className="px-4 py-3 border-b border-gray-100 bg-gradient-to-br from-[#00ab56]/[0.06] to-transparent">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#00ab56]/90">Menu tài khoản</p>
        </div>
        <nav className="flex flex-col p-1.5" aria-label="Tài khoản khách hàng">
          {KHACH_HANG_NAV.map((tab) => {
            const Icon = tab.icon;
            const isActive = tab.id === activeId;
            return (
              <Link
                key={tab.id}
                href={tab.path}
                prefetch
                className={`group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-[#00ab56] text-white shadow-md shadow-[#00ab56]/20'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                    isActive ? 'bg-white/20 text-white' : 'bg-gray-100 text-gray-500 group-hover:bg-[#00ab56]/10 group-hover:text-[#00ab56]'
                  }`}
                >
                  <Icon size={18} strokeWidth={2} aria-hidden />
                </span>
                <span className="flex-1 text-left leading-snug">{tab.label}</span>
                <ChevronRight
                  size={16}
                  className={`shrink-0 transition-transform duration-200 ${isActive ? 'text-white/80' : 'text-gray-300 group-hover:translate-x-0.5 group-hover:text-[#00ab56]'}`}
                  aria-hidden
                />
              </Link>
            );
          })}
        </nav>
        <div className="mt-auto p-3 border-t border-gray-100 bg-gray-50/80">
          <CustomerLogoutButton className="w-full justify-center py-2.5" />
        </div>
      </div>
    </aside>
  );
}
