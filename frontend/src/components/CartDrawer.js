import { X, ShoppingBag, Minus, Plus, Trash2 } from 'lucide-react';
import { formatVND } from '@/lib/formatters';

export default function CartDrawer({ isOpen, cart, cartTotal, onClose, onUpdateQuantity, onRemove, onCheckout }) {
  const count = cart.reduce((s,i)=>s+i.quantity,0);

  return (
    <>
      <div className={`fixed inset-0 bg-black/50 backdrop-blur-sm z-[65] transition-opacity duration-300 ${isOpen?'opacity-100 visible':'opacity-0 invisible pointer-events-none'}`} onClick={onClose}/>
      <div className={`fixed inset-y-0 right-0 z-[70] w-full md:w-[450px] bg-white shadow-2xl transform transition-transform duration-300 ease-in-out flex flex-col ${isOpen?'translate-x-0':'translate-x-full pointer-events-none'}`}>
        <div className="flex items-center justify-between p-6 border-b">
          <h2 className="text-xl font-bold flex items-center gap-2">Giỏ Hàng <span className="bg-gray-100 px-2 py-0.5 rounded-full text-sm">{count}</span></h2>
          <button onClick={onClose} className="p-2 text-gray-400 hover:text-gray-900 rounded-full"><X size={20}/></button>
        </div>
        <div className="flex-1 overflow-y-auto p-6 bg-[#f5f5fa]">
          {cart.length===0 ? (
            <div className="h-full flex flex-col items-center justify-center text-gray-400 space-y-3">
              <ShoppingBag size={60} strokeWidth={1} className="text-gray-300"/>
              <p className="font-medium">Giỏ hàng trống</p>
            </div>
          ) : cart.map((item)=>(
            <div key={`${item.product.id}-${item.unitId ?? item.size ?? 'default'}`} className="flex gap-4 bg-white p-4 rounded-xl border border-gray-100 mb-3">
              <div className="w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-gray-50">
                <img src={item.product.image} alt={item.product.name} className="w-full h-full object-cover mix-blend-multiply"/>
              </div>
              <div className="flex flex-col flex-1">
                <div className="flex justify-between">
                  <div>
                    <h4 className="font-semibold text-sm text-gray-900 leading-tight pr-4">{item.product.name}</h4>
                    {item.size && <span className="text-xs text-gray-500">Size: {item.size}</span>}
                  </div>
                  <button onClick={()=>onRemove(item.product.id,item.unitId)} className="text-red-400 hover:text-red-600"><Trash2 size={16}/></button>
                </div>
                <p className="text-[#00ab56] text-sm font-bold mt-1">{formatVND(item.product.price)}</p>
                <div className="flex items-center border border-gray-200 rounded-lg bg-gray-50 w-fit mt-2">
                  <button onClick={()=>onUpdateQuantity(item.product.id,item.unitId,-1)} className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-white rounded-l-lg"><Minus size={14}/></button>
                  <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                  <button onClick={()=>onUpdateQuantity(item.product.id,item.unitId,1)} className="w-8 h-8 flex items-center justify-center text-gray-600 hover:bg-white rounded-r-lg"><Plus size={14}/></button>
                </div>
              </div>
            </div>
          ))}
        </div>
        {cart.length>0 && (
          <div className="border-t p-6 bg-white">
            <div className="flex justify-between items-center mb-4">
              <span className="text-gray-600 font-medium">Tạm tính</span>
              <span className="text-2xl font-bold">{formatVND(cartTotal)}</span>
            </div>
            <p className="text-sm text-gray-500 mb-4 text-center">Phí vận chuyển và thuế được tính khi thanh toán.</p>
            <button onClick={onCheckout} className="w-full bg-[#00ab56] hover:bg-[#008a45] text-white py-4 rounded-xl font-bold text-lg transition-all hover:-translate-y-0.5">
              Thanh toán
            </button>
          </div>
        )}
      </div>
    </>
  );
}
