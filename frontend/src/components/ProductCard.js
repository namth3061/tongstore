import { useState, useRef, useEffect } from 'react';
import { Heart, Plus } from 'lucide-react';
import { formatVND } from '@/lib/formatters';
import { needsVariantPick } from '@/lib/constants';
import { useStoreContext } from '@/presentation/contexts/StoreShellProvider';

export default function ProductCard({ product, isWishlisted, onCardClick, onAddToCart, onToggleWishlist }) {
  const { cartEnabled } = useStoreContext();
  const [hovered, setHovered] = useState(false);
  const cardRef = useRef(null);
  const timerRef = useRef(null);

  // Track scroll so popup repositions if page scrolls while visible
  const [visible, setVisible] = useState(false);
  const [posStyle, setPosStyle] = useState({});

  const pickFirst = needsVariantPick(product);

  const handleMouseEnter = () => {
    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setHovered(true);
      refreshPos();
      setVisible(true);
    }, 80);
  };

  const handleMouseLeave = () => {
    clearTimeout(timerRef.current);
    setVisible(false);
    timerRef.current = setTimeout(() => setHovered(false), 60);
  };

  const refreshPos = () => {
    const rect = cardRef.current?.getBoundingClientRect();
    if (!rect) return;
    const POPUP_W = 300;
    const POPUP_H = 420;
    const GAP = 12;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = rect.left + rect.width + GAP + window.scrollX;
    let top  = rect.top  + window.scrollY;

    if (left + POPUP_W > vw + window.scrollX - 8) {
      left = rect.left - POPUP_W - GAP + window.scrollX;
    }
    if (top + POPUP_H > vh + window.scrollY - 8) {
      top = vh + window.scrollY - POPUP_H - 8;
    }
    if (top < window.scrollY + 8) top = window.scrollY + 8;

    setPosStyle({ left: `${left}px`, top: `${top}px`, width: `${POPUP_W}px` });
  };

  // Re-position on scroll or resize while visible
  useEffect(() => {
    if (!visible) return;
    const onScroll = () => refreshPos();
    const onResize = () => refreshPos();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, [visible]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  const handleQuickAdd = (e) => {
    e.stopPropagation();
    if (pickFirst) {
      onCardClick?.();
      return;
    }
    onAddToCart(product);
  };

  const sellPrice = product.sell_price ?? product.price;

  return (
    <div
      ref={cardRef}
      className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg border border-gray-100 transition-all duration-300 hover:-translate-y-1 flex flex-col cursor-pointer relative"
      onClick={onCardClick}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* ── Image Area ── */}
      <div className="relative aspect-square bg-gray-50 overflow-hidden">
        <button
          onClick={(e) => { e.stopPropagation(); onToggleWishlist(product); }}
          className="absolute top-2 right-2 z-20 p-1.5 bg-white/50 hover:bg-white backdrop-blur-md shadow-sm rounded-full text-zinc-400 hover:text-red-500 transition-all"
          aria-label="Yêu thích"
        >
          <Heart size={16} className={isWishlisted ? 'fill-red-500 text-red-500' : ''} />
        </button>

        <img
          src={product.image}
          alt={product.name}
          className={`w-full h-full object-cover mix-blend-multiply transition-all duration-500 ${
            hovered ? 'scale-105' : 'scale-100'
          }`}
        />

        {/* Discount badge */}
        {product.discount_percent > 0 && (
          <div className="absolute top-2 left-2 z-20">
            <span className="px-2 py-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full shadow">
              -{product.discount_percent}%
            </span>
          </div>
        )}

        {/* TikTok video badge directly on image */}
        {product.tiktok_url && (
          <a
            href={product.tiktok_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="absolute bottom-2 left-2 z-20 inline-flex items-center gap-1 px-2.5 py-1 bg-black/85 hover:bg-black text-white text-[11px] font-bold rounded-lg shadow-md backdrop-blur-sm transition-transform hover:scale-105 border border-white/20"
            title="Xem video trên TikTok"
          >
            <svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor">
              <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
            </svg>
            <span>TikTok</span>
          </a>
        )}

        {/* Quick Add overlay (desktop) */}
        {cartEnabled && (
        <div
          className={`absolute inset-x-0 bottom-0 p-2 transition-all duration-300 hidden md:block ${
            hovered ? 'translate-y-0 opacity-100' : 'translate-y-full opacity-0'
          }`}
        >
          <button
            onClick={handleQuickAdd}
            className="w-full bg-white/95 backdrop-blur text-zinc-900 py-2 rounded-lg text-xs font-semibold shadow-lg flex items-center justify-center gap-1.5 hover:bg-[#00ab56] hover:text-white transition-colors"
          >
            {pickFirst ? 'Thêm Giỏ Hàng' : 'Thêm vào giỏ'}
          </button>
        </div>
        )}
      </div>

      {/* ── Info ── */}
      <div className="p-3 flex flex-col flex-grow">
        <p className="text-[#00ab56] text-[10px] font-bold uppercase tracking-wider mb-1">{product.brand}</p>
        <h3 className="text-sm font-medium text-zinc-900 mb-2 line-clamp-2 leading-snug">{product.name}</h3>

        {/* TikTok Video link */}
        {product.tiktok_url && (
          <a
            href={product.tiktok_url}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 mb-2 bg-[#000000] hover:bg-gray-800 text-white text-[11px] font-semibold rounded-lg shadow-sm transition-all hover:scale-105 w-fit"
            title="Xem video trên TikTok"
          >
            <svg viewBox="0 0 24 24" width="13" height="13" fill="currentColor">
              <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
            </svg>
            <span>Video TikTok</span>
          </a>
        )}

        <div className="mt-auto flex items-center justify-between">
          <div>
            {product.discount_percent > 0 && (
              <p className="text-xs text-gray-400 line-through mb-0.5">
                {formatVND(product.price)}
              </p>
            )}
            <p className="text-base font-bold text-[#00ab56]">
              {formatVND(sellPrice)}
            </p>
          </div>

          {/* Quick Add (mobile) */}
          {cartEnabled && (
          <button
            onClick={handleQuickAdd}
            className="md:hidden w-7 h-7 rounded-full bg-[#00ab56]/10 flex items-center justify-center text-[#00ab56] hover:bg-[#00ab56] hover:text-white transition-colors shrink-0"
            aria-label="Thêm vào giỏ"
          >
            <Plus size={14} />
          </button>
          )}
        </div>
      </div>

      {/* ── Hover Image Popup (portal-like — outside card so overflow:hidden doesn't clip it) ── */}
      <div
        aria-hidden="true"
        className={`fixed z-[9999] pointer-events-none transition-all duration-300 ease-out ${
          hovered ? 'opacity-100 scale-100' : 'opacity-0 scale-95'
        }`}
        style={posStyle}
      >
        <div className="rounded-2xl overflow-hidden shadow-2xl border border-gray-200 bg-white">
          <img
            src={product.image}
            alt={product.name}
            className="w-full aspect-square object-cover"
          />
          <div className="p-3 text-center">
            <p className="text-[#00ab56] text-[10px] font-bold uppercase tracking-wider mb-1">{product.brand}</p>
            <h4 className="text-sm font-semibold text-zinc-900 line-clamp-2">{product.name}</h4>
            <p className="text-base font-bold text-[#00ab56] mt-1">
              {formatVND(sellPrice)}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
