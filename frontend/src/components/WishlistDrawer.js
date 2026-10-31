import { X, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { formatVND } from '@/lib/formatters';
import { needsVariantPick } from '@/lib/constants';

export default function WishlistDrawer({ isOpen, wishlist, onClose, onToggleWishlist, onCardClick, onAddToCart, cartEnabled = true }) {
  return (
    <>
      <div className={`fixed inset-0 bg-black/50 backdrop-blur-sm z-[65] transition-opacity duration-300 ${isOpen?'opacity-100 visible':'opacity-0 invisible pointer-events-none'}`} onClick={onClose}/>
      <div className={`fixed inset-y-0 right-0 z-[70] w-full md:w-[450px] bg-white shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col ${isOpen?'translate-x-0':'translate-x-full pointer-events-none'}`}>
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-bold flex items-center gap-2">Yêu Thích <span className="bg-red-100 text-red-600 px-2 py-0.5 rounded-full text-sm">{wishlist.length}</span></h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-900 rounded-full"><X size={20}/></button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 bg-[#f5f5fa]">
          {wishlist.length===0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-3">
              <Heart size={60} strokeWidth={1} className="text-gray-300"/>
              <p className="font-medium">Chưa có sản phẩm yêu thích</p>
            </div>
          ) : wishlist.map((item)=>(
            <div key={item.id} className="flex gap-4 bg-white p-4 rounded-xl border border-gray-100 mb-3 cursor-pointer" onClick={()=>{onCardClick(item);onClose();}}>
              <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-gray-50">
                <img src={item.image} alt={item.name} className="w-full h-full object-cover mix-blend-multiply"/>
              </div>
              <div className="flex flex-col flex-1">
                <div className="flex justify-between">
                  <h4 className="font-semibold text-sm text-gray-900 leading-tight pr-4">{item.name}</h4>
                  <button onClick={(e)=>{e.stopPropagation();onToggleWishlist(item);}} className="text-red-400 hover:text-red-600"><Trash2 size={16}/></button>
                </div>
                <p className="text-[#00ab56] text-sm font-bold mt-1">{formatVND(item.price)}</p>
                {cartEnabled && (
                <button onClick={(e)=>{
                  e.stopPropagation();
                  if (needsVariantPick(item)) {
                    onCardClick?.(item);
                    return;
                  }
                  onAddToCart(item);
                  onToggleWishlist(item);
                }}
                  className="w-full mt-2 py-2 bg-[#f5f5fa] text-[#00ab56] rounded-lg text-sm font-semibold flex items-center justify-center gap-2 hover:bg-[#00ab56] hover:text-white transition-colors">
                  <ShoppingBag size={14}/> {needsVariantPick(item) ? 'Thêm Giỏ Hàng' : 'Thêm vào giỏ'}
                </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
