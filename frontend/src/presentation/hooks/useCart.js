/**
 * useCart Hook
 * Manages cart state: add, remove, update quantity, checkout.
 */
import { useState, useCallback } from 'react';
import { orderRepository } from '../../data/repositories/OrderRepository';
import { CATEGORY_IDS } from '../../domain/entities/Product';

export function useCart(onToast, onCheckoutSuccess) {
  const [cart, setCart] = useState([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const cartTotal = cart.reduce((sum, item) => sum + item.product.price * item.quantity, 0);
  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  // ── Add to cart ─────────────────────────────────────────────────────────────
  const addToCart = useCallback((product, size = null) => {
    // Shoes require a size selection on the detail page
    const categorySlug = String(product.category_slug ?? product.category ?? '').trim().toLowerCase();
    if (categorySlug === CATEGORY_IDS.SHOES && !size) {
      onToast('Vui lòng chọn kích thước trước khi thêm!');
      return;
    }

    setCart((prev) => {
      const existing = prev.find(
        (item) => item.product.id === product.id && item.size === size
      );
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id && item.size === size
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      return [...prev, { product, quantity: 1, size }];
    });

    const msg = size
      ? `Đã thêm ${product.name} (Size ${size}) vào giỏ!`
      : `Đã thêm ${product.name} vào giỏ!`;
    onToast(msg);
  }, [onToast]);

  // ── Update quantity ──────────────────────────────────────────────────────────
  const updateQuantity = useCallback((productId, size, delta) => {
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.product.id === productId && item.size === size) {
            const next = item.quantity + delta;
            return next > 0 ? { ...item, quantity: next } : item;
          }
          return item;
        })
        .filter((item) => item.quantity > 0)
    );
  }, []);

  // ── Remove from cart ─────────────────────────────────────────────────────────
  const removeFromCart = useCallback((productId, size) => {
    setCart((prev) =>
      prev.filter((item) => !(item.product.id === productId && item.size === size))
    );
  }, []);

  // ── Checkout ─────────────────────────────────────────────────────────────────
  const checkout = useCallback(async () => {
    if (cart.length === 0) return;

    setIsSubmitting(true);
    try {
      const result = await orderRepository.createOrder({
        items: cart,
        customerName: null,
        customerPhone: null,
        customerAddress: null,
      });
      setCart([]);
      if (onCheckoutSuccess) {
        onCheckoutSuccess();
      }
      return result;
    } catch (err) {
      onToast(`Lỗi: ${err.message}`);
      throw err;
    } finally {
      setIsSubmitting(false);
    }
  }, [cart, onToast, onCheckoutSuccess]);

  return {
    cart,
    cartTotal,
    cartCount,
    isSubmitting,
    addToCart,
    updateQuantity,
    removeFromCart,
    checkout,
  };
}
