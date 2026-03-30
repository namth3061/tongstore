import { useState } from 'react';
import { Heart, Phone, ShoppingCart, Zap, Truck, ShieldCheck } from 'lucide-react';
import { formatVND } from '../../shared/utils/formatters';
import { AVAILABLE_SIZES, CATEGORY_IDS } from '../../domain/entities/Product';
import ProductCard from './ProductCard';

export default function ProductDetail({
  product,
  relatedProducts = [],
  selectedSize,
  onSizeSelect,
  onAddToCart,
  onToggleWishlist,
  isWishlisted,
  getIsWishlisted,
  onRelatedClick,
  onBack,
  onScrollToProducts,
  hotline = '',
  phone = '',
  onBuyNow,
}) {
  const [isImageHovered, setIsImageHovered] = useState(false);

  // Strip UUID from product name for display
  const displayName = product.name.replace(
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\s*-\s*/i,
    ''
  );

  // Use category_slug (e.g. 'giay') — NOT category (which may be a UUID)
  const categorySlug = String(product.category_slug ?? product.category ?? '').trim().toLowerCase();

  const isShoes = categorySlug === CATEGORY_IDS.SHOES;

  const categoryLabel =
    categorySlug === 'giay' ? 'Giày Dép Thời Trang'
    : categorySlug === 'tui' ? 'Túi Xách & Balo'
    : 'Phụ Kiện & Ví';

  return (
    <div className="max-w-[1200px] mx-auto px-4 sm:px-6 mt-6">

      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <button onClick={onBack} className="hover:text-[#00ab56]">Trang chủ</button>
        <span>/</span>
        <span className="capitalize">{categoryLabel}</span>
        <span>/</span>
        <span className="text-gray-900 font-medium truncate">{displayName}</span>
      </div>

      {/* Main Card */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8">
        <div className="flex flex-col md:flex-row gap-10">

          {/* Left: Images */}
          <div className="w-full md:w-5/12 flex flex-col gap-4">
            <div 
              onMouseEnter={() => {
                console.log('Image hovered: true');
                setIsImageHovered(true);
              }}
              onMouseLeave={() => {
                console.log('Image hovered: false');
                setIsImageHovered(false);
              }}
              className="relative w-full aspect-[4/3] rounded-2xl border border-gray-200 overflow-hidden bg-white flex items-center justify-center p-4 cursor-pointer"
            >
              <img
                src={product.image}
                alt={product.name}
                className={`w-full h-full object-contain transition-transform duration-300 ease-out ${
                  isImageHovered ? 'scale-110' : 'scale-100'
                }`}
                onLoad={() => console.log('Product image loaded:', product.image)}
              />
              <button
                onClick={() => onToggleWishlist(product)}
                className="absolute bottom-4 right-4 bg-white/80 p-2 rounded-full hover:bg-white transition-colors"
              >
                <Heart size={24} className={isWishlisted ? 'fill-red-500 text-red-500' : 'text-gray-400'} />
              </button>
            </div>

            {/* Thumbnails */}
            <div className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="w-20 h-20 shrink-0 border-2 border-gray-200 rounded-xl p-1 cursor-pointer hover:border-gray-300 transition-colors flex items-center justify-center bg-white"
                >
                  <img src={product.image} alt="thumb" className="w-full h-full object-contain" />
                </div>
              ))}
            </div>

            <button
              onClick={() => onToggleWishlist(product)}
              className="flex items-center gap-2 text-gray-700 hover:text-red-500 font-medium mt-2 w-fit transition-colors"
            >
              <Heart size={20} className={isWishlisted ? 'fill-red-500 text-red-500' : ''} />
              {isWishlisted ? 'Xóa khỏi yêu thích' : 'Thêm vào yêu thích'}
            </button>
          </div>

          {/* Right: Info & Actions */}
          <div className="w-full md:w-7/12 flex flex-col">
            <div className="text-blue-600 text-sm font-medium mb-2">{product.brand}</div>
            <h1 className="text-2xl md:text-3xl font-medium text-gray-900 mb-4 leading-snug">
              {displayName}
            </h1>

            {/* Price block */}
            <div className="mb-6 flex items-end gap-3 flex-wrap">
              {product.discount_percent > 0 && (
                <span className="px-2 py-1 bg-red-500 text-white text-xs font-bold rounded-full">
                  -{product.discount_percent}%
                </span>
              )}
              <div className="text-3xl font-bold text-[#00ab56] flex items-start">
                {formatVND(product.sell_price ?? product.price).replace('₫', '')}
                <span className="text-lg ml-1 underline underline-offset-4 decoration-2">đ</span>
              </div>
              {product.discount_percent > 0 && (
                <div className="text-xl text-gray-400 line-through flex items-start">
                  {formatVND(product.price).replace('₫', '')}
                  <span className="text-sm ml-1 underline underline-offset-4 decoration-2">đ</span>
                </div>
              )}
            </div>

            {/* Stock info */}
            {product.stock_quantity != null && (
              <div className="mb-4 text-sm">
                {product.stock_quantity > 0 ? (
                  <span className="text-green-600 font-medium">
                    Còn {product.stock_quantity.toLocaleString()} {product.default_unit}
                  </span>
                ) : (
                  <span className="text-red-500 font-medium">Hết hàng</span>
                )}
              </div>
            )}

            {/* Size Selector (Shoes only) */}
            {isShoes && (
              <div className="mb-6">
                <div className="text-sm text-gray-700 mb-3 font-medium">Kích thước</div>
                <div className="flex flex-wrap gap-3">
                  {AVAILABLE_SIZES.map((size) => (
                    <button
                      key={size}
                      onClick={() => onSizeSelect(size)}
                      className={`w-12 h-10 rounded-lg border flex items-center justify-center text-sm font-medium transition-all ${
                        selectedSize === size
                          ? 'border-[#00ab56] text-[#00ab56] bg-green-50'
                          : 'border-gray-300 text-gray-700 hover:border-[#00ab56] hover:text-[#00ab56]'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Hotline */}
            <div className="border-2 border-dashed border-gray-300 rounded-2xl p-5 mb-8 flex gap-5 items-start bg-[#f9fafb]">
              <div className="mt-1">
                <Phone size={40} className="text-indigo-700 fill-indigo-700" />
              </div>
              <div className="flex flex-col gap-1.5 text-[15px] text-gray-800">
                <div className="font-bold text-gray-900 mb-1">Gọi ngay Hotline để có giá tốt nhất</div>
                <div>HN: <span className="font-bold text-indigo-700">0984918486</span> Địa chỉ: 72 Tây Sơn</div>
                <div>HCM: <span className="font-bold text-indigo-700">0786665444</span> Địa chỉ: 561 Nguyễn Đình Chiểu Q.3</div>
                <div>CSKH: <span className="font-bold text-indigo-700">0785499555</span> Hỗ trợ 24/7</div>
                <div className="text-sm italic text-gray-500 mt-1">Tổng đài hoạt động từ 10h00 - 22h00 mỗi ngày</div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="space-y-4">
              {/* Primary Add to Cart Button */}
              <button
                onClick={() => onAddToCart(product, selectedSize)}
                disabled={product.stock_quantity === 0}
                className="group relative w-full bg-gradient-to-r from-[#d68f60] to-[#c48154] hover:from-[#c48154] hover:to-[#b37448] disabled:from-gray-400 disabled:to-gray-500 text-white font-bold py-4 px-6 rounded-xl uppercase tracking-wide transition-all duration-300 shadow-lg hover:shadow-xl hover:-translate-y-0.5 disabled:hover:translate-y-0 disabled:cursor-not-allowed overflow-hidden"
              >
                <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative flex items-center justify-center gap-3">
                  <ShoppingCart size={20} className="group-hover:scale-110 transition-transform duration-300" />
                  <span className="text-base">
                    {product.stock_quantity === 0 ? 'Hết hàng' : 'Thêm Vào Giỏ Hàng'}
                  </span>
                </div>
              </button>

              {/* Secondary Action Buttons */}
              <div className="grid grid-cols-2 gap-3">
                <button
                  onClick={() => {
                    // Validate size selection for shoes
                    if (product.category === 'giay' && !selectedSize) {
                      alert('Vui lòng chọn kích thước trước khi mua!');
                      return;
                    }
                    // Handle buy now - navigate to checkout
                    onBuyNow(product, selectedSize);
                  }}
                  disabled={product.stock_quantity === 0}
                  className="group relative bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 disabled:from-gray-400 disabled:to-gray-500 text-white font-semibold py-3.5 px-4 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg hover:-translate-y-0.5 disabled:hover:translate-y-0 disabled:cursor-not-allowed overflow-hidden"
                >
                  <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                  <div className="relative flex items-center justify-center gap-2">
                    <Zap size={18} className="group-hover:scale-110 transition-transform duration-300" />
                    <span className="text-sm">Mua Ngay</span>
                  </div>
                </button>

                <button
                  onClick={() => {
                    // Handle contact - could open contact modal or navigate
                    console.log('Contact clicked');
                  }}
                  className="group relative bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold py-3.5 px-4 rounded-lg transition-all duration-300 shadow-md hover:shadow-lg hover:-translate-y-0.5 overflow-hidden"
                >
                  <a href={`tel:${String(hotline || phone || '').replace(/\s/g, '')}`} className="block w-full h-full">
                    <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <div className="relative flex items-center justify-center gap-2">
                      <Phone size={18} className="group-hover:scale-110 transition-transform duration-300" />
                      <span className="text-sm">Liên Hệ</span>
                    </div>
                  </a>
                </button>
              </div>

              {/* Additional Info */}
              <div className="flex items-center justify-center gap-4 text-xs text-gray-500 pt-2 border-t border-gray-100">
                <div className="flex items-center gap-1">
                  <Truck size={14} />
                  <span>Giao hàng tận nơi</span>
                </div>
                <div className="w-px h-3 bg-gray-300"></div>
                <div className="flex items-center gap-1">
                  <ShieldCheck size={14} />
                  <span>Bảo hành chính hãng</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Description */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 md:p-8 mt-6">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Mô Tả Sản Phẩm</h2>
        <div className="text-gray-700 leading-relaxed space-y-4 text-[15px]">
          <p>
            Sản phẩm <strong>{displayName}</strong> đến từ thương hiệu <strong>{product.brand}</strong> mang đến sự kết hợp hoàn hảo giữa phong cách hiện đại và chất lượng vượt trội. Được chăm chút tỉ mỉ từ khâu chọn vật liệu đến từng đường kim mũi chỉ, đây chắc chắn là món đồ không thể thiếu trong bộ sưu tập của bạn.
          </p>
          <p>
            Thiết kế tinh tế với các đường nét sắc sảo, phù hợp cho nhiều dịp khác nhau từ đi làm, dạo phố đến các buổi tiệc quan trọng. Không chỉ mang lại vẻ ngoài cuốn hút, sản phẩm còn tối ưu hóa sự thoải mái tối đa cho người sử dụng trong suốt cả ngày dài.
          </p>
          <ul className="list-disc pl-5 mt-4 space-y-2">
            <li><strong>Chất liệu:</strong> Lựa chọn từ những nguồn nguyên liệu cao cấp, đảm bảo độ bền bỉ.</li>
            <li><strong>Kiểu dáng:</strong> Sang trọng, dễ dàng phối hợp với nhiều loại trang phục khác nhau.</li>
            <li><strong>Bảo hành:</strong> Cam kết hàng chính hãng, hỗ trợ đổi trả trong vòng 30 ngày theo chính sách.</li>
            <li><strong>Xuất xứ:</strong> Nhập khẩu nguyên chiếc.</li>
          </ul>
        </div>
      </div>

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <div className="mt-10 mb-8">
          <h2 className="text-xl md:text-2xl font-bold text-gray-900 mb-6">Sản Phẩm Tương Tự</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
            {relatedProducts.map((rp) => (
              <ProductCard
                key={rp.id}
                product={rp}
                isWishlisted={getIsWishlisted ? getIsWishlisted(rp.id) : false}
                onCardClick={onRelatedClick}
                onAddToCart={onAddToCart}
                onToggleWishlist={onToggleWishlist}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
