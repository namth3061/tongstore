/**
 * useWishlist Hook
 * Manages wishlist (favorite products).
 */
import { useState, useCallback } from 'react';

export function useWishlist(onToast) {
  const [wishlist, setWishlist] = useState([]);

  const toggleWishlist = useCallback((product) => {
    setWishlist((prev) => {
      const exists = prev.some((item) => item.id === product.id);
      if (exists) {
        onToast(`Đã xóa khỏi yêu thích`);
        return prev.filter((item) => item.id !== product.id);
      } else {
        onToast(`Đã thêm vào yêu thích!`);
        return [...prev, product];
      }
    });
  }, [onToast]);

  const isWishlisted = useCallback(
    (productId) => wishlist.some((item) => item.id === productId),
    [wishlist]
  );

  return { wishlist, toggleWishlist, isWishlisted };
}
