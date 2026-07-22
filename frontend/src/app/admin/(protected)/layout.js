'use client';

import { useAdminAuth } from '@/presentation/contexts/AdminAuthContext';
import { useRouter, usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { adminApi } from '@/lib/adminApi';
import {
  LayoutDashboard, Package, Layers, ShoppingCart, Users,
  LogOut, Menu, X, ChevronRight, ChevronDown, ArrowLeft,
  UserCog, Warehouse, Settings, Image, Truck,
} from 'lucide-react';

const NAV_ITEMS = [
  { href: '/admin',            label: 'Tổng quan',    icon: LayoutDashboard, exact: true },
  { href: '/admin/categories', label: 'Danh mục',     icon: Layers,          exact: false },
  { href: '/admin/products',   label: 'Sản phẩm',     icon: Package,         exact: false },
  { href: '/admin/orders',     label: 'Đơn hàng',     icon: ShoppingCart,    exact: false },
  { href: '/admin/superai-orders', label: 'Đơn SuperAI', icon: Truck,       exact: false },
  { href: '/admin/customers',  label: 'Khách hàng',   icon: Users,           exact: false },
  { href: '/admin/inventory', label: 'Kho hàng',     icon: Warehouse,       exact: false },
  { href: '/admin/slides',    label: 'Slide Banner', icon: Image,          exact: false },
  { href: '/admin/users',     label: 'Người dùng',   icon: UserCog,         exact: false },
  { href: '/admin/settings',  label: 'Cài đặt',      icon: Settings,        exact: false },
];

function Sidebar({ open, onClose, logoUrl }) {
  const pathname = usePathname();

  const isActive = (item) =>
    item.exact ? pathname === item.href : pathname.startsWith(item.href);

  return (
    <>
      {/* Mobile overlay */}
      {open && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm" onClick={onClose} />
      )}

      {/* Sidebar */}
      <aside className={`fixed inset-y-0 left-0 z-50 w-64 bg-[#1a1a2e] text-white flex flex-col transition-transform duration-300 lg:translate-x-0 ${
        open ? 'translate-x-0' : '-translate-x-full'
      }`}>

        {/* Logo */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-white/10">
          <Link href="/admin" className="flex items-center gap-2" onClick={onClose}>
            {logoUrl ? (
              <img
                src={logoUrl}
                alt="TongStore logo"
                className="w-8 h-8 rounded-xl object-cover border border-white/20 bg-white/10"
                onError={(e) => { e.currentTarget.style.display = 'none'; }}
              />
            ) : (
              <div className="w-8 h-8 bg-[#00ab56] rounded-xl flex items-center justify-center flex-shrink-0">
                <span className="text-sm font-black text-white">T</span>
              </div>
            )}
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold tracking-tight text-white">TongStore</span>
              <span className="text-[10px] bg-[#00ab56]/80 text-white px-1.5 py-0.5 rounded-full font-semibold">Admin</span>
            </div>
          </Link>
          <button onClick={onClose} className="lg:hidden text-white/60 hover:text-white">
            <X size={20} />
          </button>
        </div>

        {/* Divider label */}
        <div className="px-6 pt-5 pb-1">
          <p className="text-[10px] uppercase tracking-widest text-white/30 font-semibold">Menu</p>
        </div>

        {/* Nav */}
        <nav className="flex-1 overflow-y-auto px-3 pb-4">
          {NAV_ITEMS.map((item) => {
            const active = isActive(item);
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                prefetch={false}
                onClick={onClose}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl mb-1 transition-all duration-200 group ${
                  active
                    ? 'bg-[#00ab56] text-white shadow-lg shadow-[#00ab56]/30'
                    : 'text-white/50 hover:text-white hover:bg-white/10'
                }`}
              >
                <Icon size={18} className={active ? 'text-white' : 'text-white/50 group-hover:text-white/80'} />
                <span className="text-sm font-medium flex-1">{item.label}</span>
                {active && <ChevronRight size={14} className="opacity-60" />}
              </Link>
            );
          })}
        </nav>

        {/* Bottom */}
        <div className="p-4 border-t border-white/10">
          <Link
            href="/"
            target="_blank"
            className="flex items-center gap-2 text-white/30 hover:text-white/60 text-xs transition-colors px-2"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            Quay lại cửa hàng
          </Link>
        </div>
      </aside>
    </>
  );
}

export default function ProtectedLayout({ children }) {
  const { user, signOut, isAuthenticated, loading } = useAdminAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [logoUrl, setLogoUrl] = useState('');
  const userMenuRef = useRef(null);

  useEffect(() => {
    if (!loading && !isAuthenticated) router.replace('/admin/login');
  }, [loading, isAuthenticated, router]);

  useEffect(() => {
    let mounted = true;

    const loadAdminLogo = async () => {
      if (!isAuthenticated) return;
      try {
        const data = await adminApi.getSetting('logo_url');
        const value = String(data?.value ?? data?.data?.value ?? '').trim();
        if (mounted) setLogoUrl(value);
      } catch {
        if (mounted) setLogoUrl('');
      }
    };

    loadAdminLogo();
    return () => { mounted = false; };
  }, [isAuthenticated]);

  // Close user menu on outside click
  useEffect(() => {
    const handler = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#f5f5fa]">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-3 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-400">Đang tải…</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) return null;

  return (
    <div className="min-h-screen bg-[#f5f5fa]">

      {/* Top Header */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-white border-b border-gray-200 z-30 flex items-center px-4 lg:px-6">

        {/* Mobile menu */}
        <button
          className="lg:hidden mr-3 p-2 text-gray-500 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
          onClick={() => setSidebarOpen(true)}
        >
          <Menu size={20} />
        </button>

        <div className="flex-1" />

        {/* Right actions */}
        <div className="flex items-center gap-2">
          {/* Back button */}
          <button
            onClick={() => router.back()}
            className="flex items-center gap-1.5 px-3 py-2 text-sm text-gray-600 hover:text-[#00ab56] hover:bg-green-50 rounded-lg transition-colors"
          >
            <ArrowLeft size={16} />
            <span>Quay lại</span>
          </button>

          {/* Store link */}
          <Link
            href="/"
            target="_blank"
            className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 text-xs text-gray-500 hover:text-[#00ab56] hover:bg-green-50 rounded-lg transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
            </svg>
            Cửa hàng
          </Link>

          {/* Divider */}
          <div className="w-px h-5 bg-gray-200 hidden sm:block" />

          {/* User menu */}
          <div className="relative" ref={userMenuRef}>
            <button
              onClick={() => setUserMenuOpen(v => !v)}
              className="flex items-center gap-2.5 px-2 py-1.5 rounded-lg hover:bg-gray-100 transition-colors"
            >
              {/* Avatar */}
              <div className="w-8 h-8 bg-gradient-to-br from-[#00ab56] to-[#008a45] rounded-full flex items-center justify-center text-white text-xs font-bold">
                {user?.full_name?.[0]?.toUpperCase() ?? 'A'}
              </div>
              <div className="hidden sm:block text-left">
                <p className="text-sm font-semibold text-gray-800 leading-none">{user?.full_name}</p>
                <p className="text-[10px] text-gray-400 leading-none mt-0.5">Quản trị viên</p>
              </div>
              <ChevronDown size={14} className="text-gray-400 hidden sm:block" />
            </button>

            {/* Dropdown */}
            {userMenuOpen && (
              <div className="absolute right-0 top-full mt-1 w-52 bg-white rounded-xl shadow-lg border border-gray-100 py-1 overflow-hidden z-50">
                <div className="px-4 py-3 border-b border-gray-100">
                  <p className="text-sm font-semibold text-gray-800">{user?.full_name}</p>
                  <p className="text-xs text-gray-400">{user?.email}</p>
                </div>
                <button
                  onClick={() => { signOut(); setUserMenuOpen(false); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-50 transition-colors"
                >
                  <LogOut size={15} />
                  Đăng xuất
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} logoUrl={logoUrl} />

      {/* Page content */}
      <main className="pt-16 lg:pl-64 min-h-screen">
        <div className="p-4 sm:p-6 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
