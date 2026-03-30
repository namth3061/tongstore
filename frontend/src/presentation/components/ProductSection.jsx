import { Link } from 'react-router-dom';
import ProductCard from './ProductCard';
import { ChevronRight } from 'lucide-react';

export default function ProductSection({
  categories,
  getProductsByCategory,
  isWishlisted,
  onCardClick,
  onAddToCart,
  onToggleWishlist,
}) {
  return (
    <div id="products" className="max-w-[1600px] mx-auto px-2 sm:px-4 lg:px-6 space-y-8 pb-16">
      {categories.map((category) => {
        const items = getProductsByCategory(category.id).slice(0, 12);
        return (
          <section
            key={category.id}
            className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 sm:p-5"
          >
            {/* Section Header */}
            <div className="flex items-center justify-between mb-5 pb-3 border-b border-gray-100">
              <h2 className="text-xl md:text-2xl font-bold text-gray-900">{category.title}</h2>
              <Link
                to={`/products?category=${category.id}`}
                className="text-[#00ab56] hover:underline text-sm font-semibold flex items-center gap-1"
              >
                Xem tất cả <ChevronRight size={16} />
              </Link>
            </div>

            {/* Product Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
              {items.map((product) => (
                <ProductCard
                  key={product.id}
                  product={product}
                  isWishlisted={isWishlisted(product.id)}
                  onCardClick={onCardClick}
                  onAddToCart={onAddToCart}
                  onToggleWishlist={onToggleWishlist}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
