import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Search,
  Home,
  User,
  Heart,
  ShoppingCart,
  MapPin,
  BadgeCheck,
  Truck,
  ShieldCheck,
  RotateCcw,
  Timer,
  Tag,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

const LOCATION_FALLBACK = 'Tp. Hồ Chí Minh';

const navInactive =
  'hidden lg:flex items-center gap-1 text-gray-600 hover:text-[#00ab56] transition-colors';
const navActive = 'hidden lg:flex items-center gap-1 text-[#00ab56] font-semibold transition-colors';

export default function Header({
  isScrolled,
  userLocation,
  cartCount,
  wishlistCount,
  onCartClick,
  onWishlistClick,
}) {
  const navigate = useNavigate();
  const [desktopSearch, setDesktopSearch] = useState('');
  const [mobileSearch, setMobileSearch] = useState('');
  const { user, isAuthenticated } = useAuth();

  const runSearch = (raw) => {
    const q = raw.trim();
    const params = q ? `?q=${encodeURIComponent(q)}` : '';
    navigate(`/products${params}`);
  };

  const handleDesktopSearchSubmit = (e) => {
    e.preventDefault();
    runSearch(desktopSearch);
  };

  const handleMobileSearchSubmit = (e) => {
    e.preventDefault();
    runSearch(mobileSearch);
  };

  const displayLocation = userLocation ?? LOCATION_FALLBACK;

  return (
    <header
      className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        isScrolled
          ? 'bg-white/95 backdrop-blur-md shadow-md'
          : 'bg-white shadow-sm'
      }`}
    >
      {/* Top Banner */}
      <div className="bg-[#f0f8f1] border-b border-[#e5f2e8] text-[#00ab56] text-center py-1.5 text-[13px] font-medium hidden sm:block">
        Freeship đơn từ 45k, giảm nhiều hơn cùng{' '}
        <span className="font-bold italic uppercase">FREESHIP XTRA</span>
      </div>

      {/* Main Header */}
      <div className="py-3 sm:py-4">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-nowrap items-start md:items-center justify-between gap-3 md:gap-8">

            {/* Logo */}
            <div className="shrink-0">
              <Link to="/" className="hover:opacity-80 transition-opacity focus:outline-none">
                <img src="https://img.logoipsum.com/296.svg" alt="Logo" className="h-8 sm:h-10" />
              </Link>
            </div>

            {/* Search Bar (Desktop) */}
            <div className="flex-1 hidden md:flex flex-col gap-1.5">
              <form
                onSubmit={handleDesktopSearchSubmit}
                className="flex items-center w-full bg-white border border-gray-300 rounded-lg overflow-hidden focus-within:border-[#00ab56] transition-colors"
              >
                <div className="pl-3 pr-2 text-gray-500"><Search size={20} /></div>
                <input
                  type="search"
                  name="q"
                  value={desktopSearch}
                  onChange={(e) => setDesktopSearch(e.target.value)}
                  placeholder="Giày nữ cao cấp bao xịn..."
                  className="flex-1 py-2.5 bg-transparent outline-none text-sm text-gray-900 placeholder-gray-500"
                  autoComplete="off"
                />
                <div className="h-6 w-px bg-gray-300 mx-1" />
                <button
                  type="submit"
                  className="px-5 py-2.5 text-[#00ab56] font-medium hover:bg-[#00ab56]/10 transition-colors"
                >
                  Tìm kiếm
                </button>
              </form>
              <div className="flex gap-3.5 text-[13px] text-gray-500">
                {['giày thể thao', 'túi xách da', 'ví nữ', 'balo thời trang'].map((kw) => (
                  <button
                    key={kw}
                    type="button"
                    className="hover:text-[#00ab56] transition-colors"
                    onClick={() => {
                      setDesktopSearch(kw);
                      navigate(`/products?q=${encodeURIComponent(kw)}`);
                    }}
                  >
                    {kw}
                  </button>
                ))}
              </div>
            </div>

            {/* Actions */}
            <div className="shrink-0 min-w-fit flex flex-col items-end gap-1.5">
              <div className="flex items-center gap-3 sm:gap-5 text-gray-600 text-sm font-medium">
                <NavLink
                  to="/"
                  end
                  className={({ isActive }) => (isActive ? navActive : navInactive)}
                >
                  <Home size={22} strokeWidth={1.5} /> Trang chủ
                </NavLink>
                <NavLink
                  to="/products"
                  className={({ isActive }) => (isActive ? navActive : navInactive)}
                >
                  Sản phẩm
                </NavLink>
                <Link to="/account" className={navInactive}>
                  <User size={22} strokeWidth={1.5} />
                  {isAuthenticated && user?.full_name ? ` ${user.full_name}` : ' Tài khoản'}
                </Link>
                <div className="hidden lg:block w-px h-6 bg-gray-300" />

                {/* Wishlist */}
                <button
                  className="relative inline-flex h-9 w-9 items-center justify-center text-[#00ab56] hover:opacity-80 transition-opacity"
                  onClick={onWishlistClick}
                  aria-label="Mở danh sách yêu thích"
                >
                  <Heart size={26} strokeWidth={1.5} />
                  {wishlistCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center border-2 border-white">
                      {wishlistCount}
                    </span>
                  )}
                </button>

                {/* Cart */}
                <button
                  className="relative inline-flex h-9 w-9 items-center justify-center text-[#00ab56] hover:opacity-80 transition-opacity"
                  onClick={onCartClick}
                  aria-label="Mở giỏ hàng"
                >
                  <ShoppingCart size={26} strokeWidth={1.5} />
                  {cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center border-2 border-white">
                      {cartCount}
                    </span>
                  )}
                </button>
              </div>

              <div className="hidden lg:flex items-center gap-1 text-[13px] text-gray-500">
                <MapPin size={14} />
                Giao đến:{' '}
                <span className="text-gray-900 underline cursor-pointer truncate max-w-[200px]" title={displayLocation}>
                  {isAuthenticated && user?.address ? user.address : displayLocation}
                </span>
              </div>
            </div>
          </div>

          {/* Search Bar (Mobile) */}
          <form
            onSubmit={handleMobileSearchSubmit}
            className="md:hidden mt-4 flex items-center w-full bg-white border border-[#00ab56] rounded-lg overflow-hidden transition-colors"
          >
            <div className="pl-3 pr-2 text-gray-500"><Search size={18} /></div>
            <input
              type="search"
              name="q-mobile"
              value={mobileSearch}
              onChange={(e) => setMobileSearch(e.target.value)}
              placeholder="Tìm kiếm sản phẩm..."
              className="flex-1 py-2 bg-transparent outline-none text-sm text-gray-900 placeholder-gray-500"
              autoComplete="off"
            />
            <button
              type="submit"
              className="px-4 py-2 bg-[#00ab56] text-white font-medium text-sm hover:bg-[#008a45] transition-colors"
            >
              Tìm
            </button>
          </form>
        </div>
      </div>

      {/* Commitment Bar */}
      <div className="bg-[#f5f5fa] border-t border-gray-100 py-2 hidden lg:block">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-6 text-[13px]">
          <span className="font-bold text-[#00ab56] uppercase tracking-wide shrink-0">Cam kết</span>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-gray-700">
            <span className="inline-flex items-center gap-1">
              <BadgeCheck size={14} className="text-[#00ab56] shrink-0" aria-hidden />
              100% hàng thật
            </span>
            <div className="w-px h-3 bg-gray-300 hidden sm:block" />
            <span className="inline-flex items-center gap-1">
              <Truck size={14} className="text-[#00ab56] shrink-0" aria-hidden />
              Freeship mọi đơn
            </span>
            <div className="w-px h-3 bg-gray-300 hidden sm:block" />
            <span className="inline-flex items-center gap-1">
              <ShieldCheck size={14} className="text-[#00ab56] shrink-0" aria-hidden />
              Hoàn 200% nếu hàng giả
            </span>
            <div className="w-px h-3 bg-gray-300 hidden sm:block" />
            <span className="inline-flex items-center gap-1">
              <RotateCcw size={14} className="text-[#00ab56] shrink-0" aria-hidden />
              30 ngày đổi trả
            </span>
            <div className="w-px h-3 bg-gray-300 hidden sm:block" />
            <span className="inline-flex items-center gap-1">
              <Timer size={14} className="text-[#00ab56] shrink-0" aria-hidden />
              Giao nhanh 2h
            </span>
            <div className="w-px h-3 bg-gray-300 hidden sm:block" />
            <span className="inline-flex items-center gap-1">
              <Tag size={14} className="text-[#00ab56] shrink-0" aria-hidden />
              Giá siêu rẻ
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
