'use client';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, Home, User, Heart, ShoppingCart, MapPin } from 'lucide-react';
import { apiClient } from '@/lib/api';
import { getProductPath } from '@/lib/productPath';
import { useAuth } from '@/presentation/contexts/AuthContext';

export default function Header({
  isScrolled = false,
  userLocation = 'Chọn địa chỉ giao hàng',
  cartCount = 0,
  wishlistCount = 0,
  onCartClick,
  showCart = true,
  onWishlistClick,
  logoUrl = 'https://img.logoipsum.com/296.svg',
  storeName = 'TongStore',
}) {
  const router = useRouter();
  const { user, isAuthenticated, loading: authLoading } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [logoError, setLogoError] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggest, setLoadingSuggest] = useState(false);
  const [showSuggest, setShowSuggest] = useState(false);
  const searchBoxRef = useRef(null);

  const trimmedSearch = useMemo(() => searchTerm.trim(), [searchTerm]);

  useEffect(() => {
    const onClickOutside = (event) => {
      if (!searchBoxRef.current?.contains(event.target)) {
        setShowSuggest(false);
      }
    };
    document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, []);

  useEffect(() => {
    if (trimmedSearch.length < 2) {
      setSuggestions([]);
      setLoadingSuggest(false);
      return;
    }

    let active = true;
    setLoadingSuggest(true);
    const timer = setTimeout(async () => {
      try {
        const res = await apiClient.getProducts({ search: trimmedSearch }, 1, 6);
        if (!active) return;
        setSuggestions(Array.isArray(res?.products) ? res.products : []);
      } catch {
        if (!active) return;
        setSuggestions([]);
      } finally {
        if (active) setLoadingSuggest(false);
      }
    }, 300);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [trimmedSearch]);

  const submitSearch = () => {
    const q = trimmedSearch;
    if (!q) return;
    setShowSuggest(false);
    router.push(`/san-pham?q=${encodeURIComponent(q)}`);
  };

  const selectSuggestion = (product) => {
    setShowSuggest(false);
    const productPath = getProductPath(product);
    if (!productPath) return;
    router.push(productPath);
  };

  return (
    <header
      className={`fixed top-0 w-full z-50 transition-all duration-300 ${
        isScrolled ? 'bg-white/95 backdrop-blur-md shadow-md' : 'bg-white shadow-sm'
      }`}
    >
      <div className="bg-[#f0f8f1] border-b border-[#e5f2e8] text-[#00ab56] text-center py-1.5 text-[13px] font-medium hidden sm:block">
        Freeship đơn từ 45k, giảm nhiều hơn cùng <span className="font-bold uppercase italic">FREESHIP XTRA</span>
      </div>
      <div className="py-3 sm:py-4">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-nowrap items-start md:items-center justify-between gap-3 md:gap-8">
            <div className="shrink-0">
              <Link href="/" className="hover:opacity-80 transition-opacity focus:outline-none flex items-center">
                {logoError || !logoUrl ? (
                  <span className="text-2xl font-black tracking-tight text-[#00ab56]">
                    Tong<span className="text-gray-900">Store</span>
                  </span>
                ) : (
                  <img
                    src={logoUrl}
                    alt={storeName}
                    className="h-10 sm:h-12 object-contain"
                    onError={() => setLogoError(true)}
                  />
                )}
              </Link>
            </div>

            <div className="flex-1 hidden md:flex flex-col gap-1.5">
              <div ref={searchBoxRef} className="relative">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    submitSearch();
                  }}
                  className="flex items-center w-full bg-white border border-gray-300 rounded-lg overflow-hidden focus-within:border-[#00ab56] transition-colors"
                >
                  <div className="pl-3 pr-2 text-gray-500"><Search size={20} /></div>
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setShowSuggest(true);
                    }}
                    onFocus={() => setShowSuggest(true)}
                    placeholder="giày bóng rổ, balo elite.."
                    className="flex-1 py-2.5 bg-transparent outline-none text-sm text-gray-900 placeholder-gray-500"
                  />
                  <div className="h-6 w-px bg-gray-300 mx-1" />
                  <button type="submit" className="px-5 py-2.5 text-[#00ab56] font-medium hover:bg-[#00ab56]/10 transition-colors">
                    Tìm kiếm
                  </button>
                </form>

                {showSuggest && trimmedSearch.length >= 2 && (
                  <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-50 max-h-80 overflow-auto">
                    {loadingSuggest ? (
                      <div className="px-4 py-3 text-sm text-gray-500">Đang tìm...</div>
                    ) : suggestions.length > 0 ? (
                      suggestions.map((product) => (
                        <button
                          key={product.id}
                          type="button"
                          onClick={() => selectSuggestion(product)}
                          className="w-full text-left px-4 py-2.5 hover:bg-gray-50 border-b border-gray-100 last:border-b-0"
                        >
                          <p className="text-sm text-gray-900 line-clamp-1">{product.name}</p>
                          <p className="text-xs text-gray-500">{Number(product.price || 0).toLocaleString('vi-VN')}đ</p>
                        </button>
                      ))
                    ) : (
                      <div className="px-4 py-3 text-sm text-gray-500">Không có gợi ý phù hợp</div>
                    )}
                  </div>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-3 text-[13px] text-gray-500">
                {['Giày thể thao, bóng rổ', 'Phụ kiện', 'Balo', 'Túi xách'].map((kw, idx, arr) => (
                  <span key={kw} className="flex items-center gap-3">
                    <button
                      type="button"
                      className="hover:text-[#00ab56] transition-colors"
                      onClick={() => router.push(`/san-pham?q=${encodeURIComponent(kw)}`)}
                    >
                      {kw}
                    </button>
                    {idx < arr.length - 1 && <span className="text-gray-300 select-none">-</span>}
                  </span>
                ))}
              </div>
            </div>

            <div className="shrink-0 min-w-fit flex flex-col items-end gap-1.5">
              <div className="flex items-center gap-3 sm:gap-5 text-gray-600 text-sm font-medium">
                <Link href="/" className="hidden lg:flex items-center gap-1 hover:text-[#00ab56] transition-colors">
                  <Home size={22} strokeWidth={1.5} /> Trang chủ
                </Link>
                <Link href="/san-pham" className="hidden lg:flex items-center gap-1 hover:text-[#00ab56] transition-colors">
                  Sản phẩm
                </Link>
                <button
                  onClick={() => {
                    if (isAuthenticated) {
                      router.push('/khach-hang');
                    } else {
                      router.push('/login');
                    }
                  }}
                  className="hidden lg:flex items-center gap-1 hover:text-[#00ab56] transition-colors"
                >
                  <User size={22} strokeWidth={1.5} />
                  {isAuthenticated && user?.full_name ? ` ${user.full_name}` : ' Tài khoản'}
                </button>
                <div className="hidden lg:block w-px h-6 bg-gray-300" />

              <button
                  className="relative text-[#00ab56] hover:opacity-80 transition-opacity flex items-center gap-1"
                  onClick={() => onWishlistClick?.()}
                  aria-label="Mở danh sách yêu thích"
              >
                  <Heart size={26} strokeWidth={1.5} />
                  {wishlistCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center border-2 border-white">
                      {wishlistCount}
                    </span>
                  )}
                </button>

                {showCart && (
                <button
                  className="relative text-[#00ab56] hover:opacity-80 transition-opacity flex items-center gap-1"
                  onClick={() => onCartClick?.()}
                  aria-label="Mở giỏ hàng"
                >
                  <ShoppingCart size={26} strokeWidth={1.5} />
                  {cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-2 bg-red-500 text-white text-[10px] font-bold h-4 w-4 rounded-full flex items-center justify-center border-2 border-white">
                      {cartCount}
                    </span>
                  )}
                </button>
                )}
              </div>

              <div className="hidden lg:flex items-center gap-1 text-[13px] text-gray-500">
                <MapPin size={14} />
                Giao đến:{' '}
                <span className="text-gray-900 underline cursor-pointer truncate max-w-[200px]" title={isAuthenticated && user?.address ? user.address : userLocation}>
                  {isAuthenticated && user?.address ? user.address : userLocation}
                </span>
              </div>
            </div>
          </div>

          <div className="md:hidden mt-4 flex items-center w-full bg-white border border-[#00ab56] rounded-lg overflow-hidden transition-colors">
            <div className="pl-3 pr-2 text-gray-500"><Search size={18} /></div>
            <input
              type="text"
              placeholder="giày bóng rổ, balo elite.."
              className="flex-1 py-2 bg-transparent outline-none text-sm text-gray-900 placeholder-gray-500"
            />
            <button className="px-4 py-2 bg-[#00ab56] text-white font-medium text-sm hover:bg-[#008a45] transition-colors">
              Tìm
            </button>
          </div>
        </div>
      </div>

      <div className="bg-[#f5f5fa] border-t border-gray-100 py-2 hidden lg:block">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-6 text-[13px]">
          <span className="font-bold text-[#00ab56] uppercase tracking-wide">Cam kết</span>
          <div className="flex items-center gap-4 text-gray-700">
            <span className="flex items-center gap-1">Hàng tốt</span>
            <div className="w-px h-3 bg-gray-300" />
            <span className="flex items-center gap-1">Shipcod toàn quốc</span>
            <div className="w-px h-3 bg-gray-300" />
            <span className="flex items-center gap-1">Giao nhanh</span>
            <div className="w-px h-3 bg-gray-300" />
            <span className="flex items-center gap-1">Giá rẻ</span>
          </div>
        </div>
      </div>
    </header>
  );
}
