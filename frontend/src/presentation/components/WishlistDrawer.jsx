import { X, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { formatVND } from '../../shared/utils/formatters';
import { CATEGORY_IDS } from '../../domain/entities/Product';

export default function WishlistDrawer({
  isOpen,
  wishlist,
  onClose,
  onToggleWishlist,
  onCardClick,
  onAddToCart,
}) {
  return (
    <>
      {/* Backdrop */}
      <div
        className={`fixed inset-0 bg-black/50 backdrop-blur-sm z-50 transition-opacity duration-300 ${
          isOpen ? 'opacity-100 visible' : 'opacity-0 invisible'
        }`}
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`fixed inset-y-0 right-0 z-50 w-full md:w-[450px] bg-white shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col ${
          isOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-100">
          <h2 className="text-xl font-bold flex items-center gap-2">
            Yêu Thích{' '}
            <span className="bg-red-100 text-red-600 px-2 py-0.5 rounded-full text-sm">{wishlist.length}</span>
          </h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-400 hover:text-gray-900 hover:bg-gray-100 rounded-full transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 bg-[#f5f5fa]">
          {wishlist.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-4">
              <Heart size={64} strokeWidth={1} className="text-gray-300" />
              <p className="text-lg font-medium">Chưa có sản phẩm yêu thích</p>
            </div>
          ) : (
            <div className="space-y-4">
              {wishlist.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm cursor-pointer"
                  onClick={() => { onCardClick(item); onClose(); }}
                >
                  <div className="w-20 h-20 bg-gray-50 rounded-lg overflow-hidden shrink-0">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover mix-blend-multiply"
                    />
                  </div>
                  <div className="flex flex-col flex-1">
                    <div className="flex justify-between items-start mb-1">
                      <h4 className="font-semibold text-gray-900 leading-tight pr-4 text-sm">{item.name}</h4>
                      <button
                        onClick={(e) => { e.stopPropagation(); onToggleWishlist(item); }}
                        className="text-red-400 hover:text-red-600 p-1"
                        aria-label="Xóa khỏi yêu thích"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <p className="text-[#00ab56] text-sm font-bold mb-3">{formatVND(item.price)}</p>

                    <div className="mt-auto">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          if (item.category === CATEGORY_IDS.SHOES) {
                            onCardClick(item);
                            onClose();
                          } else {
                            onAddToCart(item);
                            onToggleWishlist(item);
                          }
                        }}
                        className="w-full py-2 bg-[#f5f5fa] text-[#00ab56] rounded-lg text-sm font-semibold hover:bg-[#00ab56] hover:text-white transition-colors flex items-center justify-center gap-2"
                      >
                        <ShoppingBag size={16} />
                        {item.category === CATEGORY_IDS.SHOES ? 'Thêm Giỏ Hàng' : 'Thêm vào giỏ'}
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}
