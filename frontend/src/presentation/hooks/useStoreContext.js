/**
 * useStoreContext
 * Shared cart, wishlist, and toast state for Next.js pages.
 * Replaces duplicate inline logic across product detail and listing pages.
 */
import { useState, useCallback, useRef } from 'react';
import { apiClient } from '@/lib/api';

export function useStoreContext() {
  // ── Toast ──────────────────────────────────────────────────────────────────
  const [toast, setToast]       = useState({ show: false, message: '' });
  const toastRef                = useRef(null);

  const showToast = useCallback((message) => {
    if (toastRef.current) clearTimeout(toastRef.current);
    setToast({ show: true, message });
    toastRef.current = setTimeout(() => setToast({ show: false, message: '' }), 3000);
  }, []);

  // ── Wishlist ────────────────────────────────────────────────────────────────
  const [wishlist, setWishlist] = useState([]);

  const toggleWishlist = useCallback((product) => {
    setWishlist((prev) => {
      const exists = prev.some((item) => item.id === product.id);
      if (exists) { showToast('Đã xóa khỏi yêu thích'); return prev.filter((i) => i.id !== product.id); }
      showToast('Đã thêm vào yêu thích!'); return [...prev, product];
    });
  }, [showToast]);

  const isWishlisted = useCallback((id) => wishlist.some((i) => i.id === id), [wishlist]);

  // ── Cart ───────────────────────────────────────────────────────────────────
  const [cart,       setCart]       = useState([]);
  const [isCartOpen,    setIsCartOpen]    = useState(false);
  const [isWishOpen,     setIsWishOpen]    = useState(false);
  const [isSubmitting,   setIsSubmitting] = useState(false);

  const cartTotal = cart.reduce((s, i) => s + i.product.price * i.quantity, 0);
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  const addToCart = useCallback((product, size = null) => {
    setCart((prev) => {
      const ex = prev.find((i) => i.product.id === product.id && i.size === size);
      if (ex) return prev.map((i) =>
        i.product.id === product.id && i.size === size
          ? { ...i, quantity: i.quantity + 1 }
          : i
      );
      return [...prev, { product, quantity: 1, size }];
    });
    showToast(size ? `Đã thêm ${product.name} (Size ${size})!` : `Đã thêm ${product.name}!`);
    setIsCartOpen(true);
  }, [showToast]);

  const updateQuantity = useCallback((id, size, d) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.product.id === id && i.size === size
            ? { ...i, quantity: Math.max(1, i.quantity + d) }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  }, []);

  const removeFromCart = useCallback((id, size) => {
    setCart((prev) => prev.filter((i) => !(i.product.id === id && i.size === size)));
  }, []);

  const handleCheckout = useCallback(async () => {
    if (!cart.length) return;
    setIsCartOpen(false);
    setIsSubmitting(true);
    try {
      await apiClient.createOrder({
        items: cart.map((i) => ({ product_id: i.product.id, quantity: i.quantity, size: i.size })),
      });
      showToast('Đặt hàng thành công!');
      setCart([]);
    } catch (e) {
      showToast(`Lỗi: ${e.message}`);
      throw e;
    } finally {
      setIsSubmitting(false);
    }
  }, [cart, showToast]);

  return {
    // Cart
    cart, cartTotal, cartCount, isCartOpen, isSubmitting,
    addToCart, updateQuantity, removeFromCart, handleCheckout,
    openCart:  () => setIsCartOpen(true),
    closeCart: () => setIsCartOpen(false),
    // Wishlist
    wishlist, wishlistCount: wishlist.length, isWishOpen,
    toggleWishlist, isWishlisted,
    openWishlist:  () => setIsWishOpen(true),
    closeWishlist: () => setIsWishOpen(false),
    // Toast
    toast, showToast,
  };
}
