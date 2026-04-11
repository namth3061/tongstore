'use client';

import Link from 'next/link';
import { KHACH_HANG_NAV } from '@/app/khach-hang/khachHangNav';

/** Sticky pill nav — mobile only; desktop uses sidebar. */
export default function KhachHangTabBar({ activeId }) {
  return (
    <div className="md:hidden -mx-4 px-4 sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8 2xl:-mx-10 2xl:px-10 mb-5 sticky top-[118px] sm:top-[132px] z-20 bg-[#f5f5fa]/90 backdrop-blur-md py-3 border-b border-gray-200/60">
      <p className="text-[11px] font-semibold uppercase tracking-wider text-gray-400 mb-2">Danh mục</p>
      <div className="flex gap-2 overflow-x-auto pb-1 -mb-1 snap-x snap-mandatory [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
        {KHACH_HANG_NAV.map((tab) => {
          const Icon = tab.icon;
          const active = tab.id === activeId;
          return (
            <Link
              key={tab.id}
              href={tab.path}
              prefetch
              scroll
              className={`snap-start shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-sm font-semibold border transition-all duration-200 ${
                active
                  ? 'bg-[#00ab56] text-white border-[#00ab56] shadow-md shadow-[#00ab56]/25'
                  : 'bg-white text-gray-600 border-gray-200 hover:border-[#00ab56]/35 hover:text-gray-900'
              }`}
            >
              <Icon size={15} strokeWidth={2} className="opacity-90" aria-hidden />
              {tab.shortLabel}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
