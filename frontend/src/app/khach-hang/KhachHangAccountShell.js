'use client';

import Link from 'next/link';
import StoreShell from '@/components/StoreShell';
import KhachHangSidebar from '@/app/khach-hang/KhachHangSidebar';
import KhachHangTabBar from '@/app/khach-hang/KhachHangTabBar';

/**
 * Shared layout: breadcrumb, hero, mobile pills + desktop sidebar, content card.
 */
export default function KhachHangAccountShell({
  activeId,
  title,
  subtitle,
  cartCount,
  wishlistCount,
  openCart,
  openWishlist,
  children,
}) {
  return (
    <StoreShell
      wrapperClassName="min-h-screen bg-[#f5f5fa]"
      headerProps={{
        cartCount,
        wishlistCount,
        onCartClick: openCart,
        onWishlistClick: openWishlist,
      }}
    >
      <main className="w-full max-w-[1600px] mx-auto pt-[120px] sm:pt-[140px] pb-16 lg:pb-20 px-4 sm:px-6 lg:px-8 2xl:px-10">
        <nav className="flex items-center gap-1.5 text-xs text-gray-400 mb-4" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-[#00ab56] transition-colors">
            Trang chủ
          </Link>
          <span className="text-gray-300" aria-hidden>
            /
          </span>
          <span className="text-gray-600 font-medium">Tài khoản</span>
        </nav>

        <header className="mb-3 sm:mb-4 lg:mb-6">
          {/* <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 tracking-tight">{title}</h1>
          {subtitle ? (
            <p className="text-sm sm:text-base text-gray-500 mt-2 max-w-3xl leading-relaxed">{subtitle}</p>
          ) : null} */}
        </header>

        <KhachHangTabBar activeId={activeId} />

        {/* Mobile: stacked. md+: sidebar + content; grid keeps ratio stable on wide screens */}
        <div className="grid grid-cols-1 md:grid-cols-[minmax(200px,260px)_minmax(0,1fr)] lg:grid-cols-[minmax(220px,280px)_minmax(0,1fr)] xl:grid-cols-[minmax(240px,300px)_minmax(0,1fr)] gap-6 lg:gap-8 xl:gap-10 items-start">
          <KhachHangSidebar activeId={activeId} />

          <div className="min-w-0 w-full">
            <div className="bg-white rounded-2xl sm:rounded-3xl border border-gray-100 shadow-sm shadow-gray-200/30 overflow-hidden ring-1 ring-black/[0.03]">
              <div className="p-5 sm:p-7 lg:p-8 xl:p-10">{children}</div>
            </div>
          </div>
        </div>
      </main>
    </StoreShell>
  );
}
