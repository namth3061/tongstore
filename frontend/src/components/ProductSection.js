import Link from 'next/link';
import ProductCard from './ProductCard';
import { ChevronRight } from 'lucide-react';

export default function ProductSection({ categories = [], getProductsByCategory, isWishlisted, onCardClick, onAddToCart, onToggleWishlist }) {
  return (
    <div id="products" className="max-w-[1600px] mx-auto px-2 sm:px-4 lg:px-6 space-y-8 pb-16">
      {categories.map((cat) => {
        const items = getProductsByCategory(cat.id)?.slice(0, 12) ?? [];
        return (
          <section key={cat.id} className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-5">
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-gray-100">
              <h2 className="text-xl md:text-2xl font-bold">{cat.title}</h2>
              <Link href={`/san-pham?category=${cat.id}`} className="text-[#00ab56] hover:underline text-sm font-semibold flex items-center gap-1">
                Xem tất cả <ChevronRight size={16}/>
              </Link>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
              {items.map((p) => (
                <ProductCard key={p.id} product={p} isWishlisted={isWishlisted(p.id)}
                  onCardClick={()=>onCardClick(p)} onAddToCart={onAddToCart} onToggleWishlist={onToggleWishlist}/>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
