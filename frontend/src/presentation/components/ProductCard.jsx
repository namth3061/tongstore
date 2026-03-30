import { ShoppingBag, Heart, Plus } from 'lucide-react';
import { formatVND } from '../../shared/utils/formatters';
import { CATEGORY_IDS } from '../../domain/entities/Product';

export default function ProductCard({
  product,
  isWishlisted,
  onCardClick,
  onAddToCart,
  onToggleWishlist,
}) {
  const categorySlug = String(product.category_slug ?? product.category ?? '').trim().toLowerCase();
  const isShoes = categorySlug === CATEGORY_IDS.SHOES;

  const displayName = product.name.replace(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\s*-\s*/i,
    ''
  );

  const handleQuickAdd = (e) => {
    e.stopPropagation();
    if (isShoes) {
      onCardClick(product);
    } else {
      onAddToCart(product);
    }
  };

  return (
    <div
      className="group bg-white rounded-xl overflow-hidden shadow-sm hover:shadow-lg border border-gray-100 transition-all duration-300 hover:-translate-y-1 flex flex-col cursor-pointer"
      onClick={() => onCardClick(product)}
    >
      {/* Image Area */}
      <div className="relative aspect-square bg-gray-50 overflow-hidden">
        {/* Wishlist Button */}
        <button
          onClick={(e) => { e.stopPropagation(); onToggleWishlist(product); }}
          className="absolute top-2 right-2 z-20 p-1.5 bg-white/50 hover:bg-white backdrop-blur-md shadow-sm rounded-full text-zinc-400 hover:text-red-500 transition-all"
          aria-label="Yêu thích"
        >
          <Heart
            size={16}
            className={isWishlisted ? 'fill-red-500 text-red-500' : ''}
          />
        </button>

        <img
          src={product.image}
          alt={displayName}
          className="w-full h-full object-cover mix-blend-multiply group-hover:scale-105 transition-transform duration-500"
        />

        {/* Discount badge */}
        {product.discount_percent > 0 && (
          <div className="absolute top-2 left-2 z-20">
            <span className="px-2 py-0.5 bg-red-500 text-white text-[10px] font-bold rounded-full shadow">
              -{product.discount_percent}%
            </span>
          </div>
        )}

        {/* Quick Add (desktop) */}
        <div className="absolute inset-x-0 bottom-0 p-2 translate-y-full group-hover:translate-y-0 transition-transform duration-300 hidden md:block">
          <button
            onClick={handleQuickAdd}
            className="w-full bg-white/95 backdrop-blur text-zinc-900 py-2 rounded-lg text-xs font-semibold shadow-lg flex items-center justify-center gap-1.5 hover:bg-[#00ab56] hover:text-white transition-colors"
          >
            <ShoppingBag size={14} /> Thêm
          </button>
        </div>
      </div>

      {/* Info */}
      <div className="p-3 flex flex-col flex-grow">
        <p className="text-[#00ab56] text-[10px] font-bold uppercase tracking-wider mb-1">
          {product.brand}
        </p>
        <h3 className="text-sm font-medium text-zinc-900 mb-2 line-clamp-2 leading-snug">
          {displayName}
        </h3>

        <div className="mt-auto flex items-center justify-between">
          <div>
            {product.discount_percent > 0 && (
              <p className="text-xs text-gray-400 line-through mb-0.5">
                {formatVND(product.price)}
              </p>
            )}
            <p className="text-base font-bold text-[#00ab56]">
              {formatVND(product.sell_price ?? product.price)}
            </p>
          </div>

          {/* Quick Add (mobile) */}
          <button
            onClick={handleQuickAdd}
            className="md:hidden w-7 h-7 rounded-full bg-[#00ab56]/10 flex items-center justify-center text-[#00ab56] hover:bg-[#00ab56] hover:text-white transition-colors shrink-0"
            aria-label="Thêm vào giỏ"
          >
            <Plus size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}
