import { X, ShoppingBag, Minus, Plus, Trash2 } from 'lucide-react';
import { formatVND } from '../../shared/utils/formatters';

export default function CartDrawer({
  isOpen,
  cart,
  cartTotal,
  onClose,
  onUpdateQuantity,
  onRemove,
  onCheckout,
  isSubmitting,
}) {
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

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
            Giỏ Hàng{' '}
            <span className="bg-gray-100 text-gray-600 px-2 py-0.5 rounded-full text-sm">{cartCount}</span>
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
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-4">
              <ShoppingBag size={64} strokeWidth={1} className="text-gray-300" />
              <p className="text-lg font-medium">Giỏ hàng của bạn đang trống</p>
            </div>
          ) : (
            <div className="space-y-4">
              {cart.map((item) => (
                <div key={`${item.product.id}-${item.unitId}`} className="flex gap-4 bg-white p-4 rounded-xl border border-gray-100 shadow-sm">
                  <div className="w-20 h-20 bg-gray-50 rounded-lg overflow-hidden shrink-0">
                    <img
                      src={item.product.image}
                      alt={item.product.name}
                      className="w-full h-full object-cover mix-blend-multiply"
                    />
                  </div>
                  <div className="flex flex-col flex-1">
                    <div className="flex justify-between items-start mb-1">
                      <div>
                        <h4 className="font-semibold text-gray-900 leading-tight pr-4 text-sm">{item.product.name}</h4>
                        {item.size && (
                          <span className="text-xs text-gray-500 mt-0.5 block">Size: {item.size}</span>
                        )}
                      </div>
                      <button
                        onClick={() => onRemove(item.product.id, item.unitId)}
                        className="text-red-400 hover:text-red-600 p-1"
                        aria-label="Xóa sản phẩm"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                    <p className="text-[#00ab56] text-sm font-bold mb-3">{formatVND(item.product.price)}</p>

                    {/* Quantity Controls */}
                    <div className="flex items-center border border-gray-200 rounded-lg bg-gray-50 w-fit">
                      <button
                        onClick={() => onUpdateQuantity(item.product.id, item.unitId, -1)}
                        className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-white rounded-l-lg"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                      <button
                        onClick={() => onUpdateQuantity(item.product.id, item.unitId, 1)}
                        className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-white rounded-r-lg"
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {cart.length > 0 && (
          <div className="border-t border-gray-100 p-6 bg-white shadow-[0_-10px_40px_rgba(0,0,0,0.05)]">
            <div className="flex justify-between items-center mb-6">
              <span className="text-gray-600 font-medium">Tạm tính</span>
              <span className="text-2xl font-bold text-gray-900">{formatVND(cartTotal)}</span>
            </div>
            <p className="text-sm text-gray-500 mb-6 text-center">Phí vận chuyển và thuế sẽ được tính khi thanh toán.</p>
            <button
              onClick={onCheckout}
              disabled={isSubmitting}
              className="w-full bg-[#00ab56] hover:bg-[#008a45] disabled:opacity-60 text-white py-4 rounded-xl font-bold text-lg shadow-md transition-all hover:-translate-y-0.5"
            >
              {isSubmitting ? 'Đang xử lý...' : 'Thanh toán'}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
