/**
 * StoreShellProvider
 * Shared cart, wishlist, toast state for ALL non-admin pages.
 * Wraps children; rendered once in the root layout so every page
 * reads from the same instance — no more duplicate state per page.
 */
'use client';

import { createContext, useContext, useState, useCallback, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { apiClient, STOREFRONT_SESSION_EXPIRED_EVENT } from '@/lib/api';
import { settingsPayloadToMap, buildInitialSiteSettings } from '@/lib/storeSettingsMap';
import { needsVariantPick } from '@/lib/constants';
import { getProductPath } from '@/lib/productPath';
import CartDrawer     from '@/components/CartDrawer';
import WishlistDrawer from '@/components/WishlistDrawer';
import Toast         from '@/components/Toast';

/** @type {import('react').Context<StoreContextValue>} */
const StoreContext = createContext(null);

function cartLineMatch(item, productId, unitId) {
  return item.product.id === productId && String(item.unitId ?? '') === String(unitId ?? '');
}

const DEFAULT_SITE_SETTINGS = {
  storeName: 'TongStore',
  storeTagline: 'Giày và túi xách cao cấp.',
  logoUrl: 'https://img.logoipsum.com/296.svg',
  footerText: '',
  cartEnabled: true,
  hotline: '',
  phone: '',
  email: '',
  address: '',
  zaloUrl: '',
  messengerUrl: '',
  facebookUrl: '',
};

export function StoreShellProvider({ children, initialSiteSettings = null }) {
  const router = useRouter();

  // ── Store branding (header/footer) — shared by every shop page via StoreShell ──
  // `initialSiteSettings` từ layout (SSR) để nút Zalo/điện thoại có data ngay, không chờ fetch client.
  const [siteSettings, setSiteSettings] = useState(() => ({
    ...DEFAULT_SITE_SETTINGS,
    ...(initialSiteSettings && typeof initialSiteSettings === 'object' ? initialSiteSettings : {}),
  }));

  useEffect(() => {
    let active = true;
    Promise.all([
      apiClient.getSettingsByGroup('general').catch(() => null),
      apiClient.getSettingsByGroup('contact').catch(() => null),
    ]).then(([generalData, contactData]) => {
      if (!active) return;
      if (generalData == null && contactData == null) return;
      const generalMap = settingsPayloadToMap(generalData);
      const contactMap = settingsPayloadToMap(contactData);
      // Không ghi đè state từ SSR/layout nếu API trả về không có dòng (vd. backend tắt / lỗi proxy).
      if (!Object.keys(generalMap).length && !Object.keys(contactMap).length) return;
      const next = buildInitialSiteSettings(generalMap, contactMap);
      setSiteSettings((prev) => ({
        ...prev,
        ...next,
      }));
    });
    return () => { active = false; };
  }, []);

  // ── Toast ──────────────────────────────────────────────────────────────────
  const [toast, setToast] = useState({ show: false, message: '' });
  const toastRef = useRef(null);

  const showToast = useCallback((message) => {
    if (toastRef.current) clearTimeout(toastRef.current);
    setToast({ show: true, message });
    toastRef.current = setTimeout(() => setToast({ show: false, message: '' }), 3000);
  }, []);

  // ── Wishlist ────────────────────────────────────────────────────────────────
  const [wishlist,    setWishlist]    = useState([]);
  const [wishlistReady, setWishlistReady] = useState(false);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('tongstore_wishlist') || '[]');
      setWishlist(stored);
    } catch {}
    setWishlistReady(true);
  }, []);

  useEffect(() => {
    if (!wishlistReady) return;
    try { localStorage.setItem('tongstore_wishlist', JSON.stringify(wishlist)); } catch {}
  }, [wishlist, wishlistReady]);

  const [isWishOpen,  setIsWishOpen]  = useState(false);

  const toggleWishlist = useCallback((product) => {
    setWishlist((prev) => {
      const exists = prev.some((item) => item.id === product.id);
      if (exists) {
        showToast('Đã xóa khỏi yêu thích');
        return prev.filter((i) => i.id !== product.id);
      }
      showToast('Đã thêm vào yêu thích!');
      return [...prev, product];
    });
  }, [showToast]);

  const isWishlisted  = useCallback((id) => wishlist.some((i) => i.id === id), [wishlist]);
  const openWishlist  = useCallback(() => setIsWishOpen(true),  []);
  const closeWishlist = useCallback(() => setIsWishOpen(false), []);

  // ── Cart ───────────────────────────────────────────────────────────────────
  const [cart,          setCart]          = useState([]);
  const [cartReady,      setCartReady]    = useState(false);

  useEffect(() => {
    try {
      const stored = JSON.parse(localStorage.getItem('tongstore_cart') || '[]');
      setCart(stored);
    } catch {}
    setCartReady(true);
  }, []);

  useEffect(() => {
    if (!cartReady) return;
    try { localStorage.setItem('tongstore_cart', JSON.stringify(cart)); } catch {}
  }, [cart, cartReady]);

  useEffect(() => {
    const onExpired = () => {
      setWishlist([]);
      setCart([]);
    };
    window.addEventListener(STOREFRONT_SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(STOREFRONT_SESSION_EXPIRED_EVENT, onExpired);
  }, []);

  const [isCartOpen,    setIsCartOpen]    = useState(false);
  const [isSubmitting,  setIsSubmitting]  = useState(false);

  const cartTotal = cart.reduce((s, i) => s + (i.product.sell_price ?? i.product.price) * i.quantity, 0);
  const cartCount = cart.reduce((s, i) => s + i.quantity, 0);

  const cartEnabled = siteSettings.cartEnabled !== false;

  const addToCart = useCallback((product, size = null, unitId = null, maxQty = null, qty = 1) => {
    if (!cartEnabled) {
      showToast('Cửa hàng tạm ngưng nhận đơn trực tuyến. Vui lòng liên hệ để đặt hàng.');
      return;
    }
    const addQty = Math.min(9999, Math.max(1, Math.floor(Number(qty) || 1)));
    const uid = unitId || product.default_unit_id;
    if (!uid) {
      showToast('Không xác định được đơn vị tồn kho. Vui lòng thử lại sau.');
      return;
    }
    if (needsVariantPick(product) && (!size || !unitId)) {
      showToast('Vui lòng chọn phân loại / kích thước trước khi thêm vào giỏ hàng.');
      return;
    }

    setCart((prev) => {
      const ex = prev.find((i) => cartLineMatch(i, product.id, uid));
      if (ex) {
        if (ex.maxQty != null && ex.quantity + addQty > ex.maxQty) {
          queueMicrotask(() => showToast(`Chỉ còn tối đa ${ex.maxQty} sản phẩm cho mục này.`));
          return prev;
        }
        return prev.map((i) =>
          cartLineMatch(i, product.id, uid)
            ? { ...i, quantity: i.quantity + addQty }
            : i
        );
      }
      if (maxQty != null && maxQty < 1) {
        queueMicrotask(() => showToast('Size này đã hết hàng.'));
        return prev;
      }
      const resolvedMax =
        maxQty ?? (product.stock_quantity != null ? Number(product.stock_quantity) : undefined);
      return [...prev, {
        product,
        quantity: addQty,
        size,
        unitId: uid,
        maxQty: resolvedMax,
      }];
    });
    showToast(size ? `Đã thêm ${addQty} × ${product.name} (Size ${size})!` : `Đã thêm ${addQty} × ${product.name}!`);
    setIsCartOpen(true);
  }, [showToast, cartEnabled]);

  const updateQuantity = useCallback((id, unitId, delta) => {
    setCart((prev) =>
      prev
        .map((i) => {
          if (!cartLineMatch(i, id, unitId)) return i;
          if (delta > 0 && i.maxQty != null && i.quantity + delta > i.maxQty) {
            queueMicrotask(() => showToast(`Chỉ còn tối đa ${i.maxQty} sản phẩm.`));
            return i;
          }
          return { ...i, quantity: Math.max(1, i.quantity + delta) };
        })
        .filter((i) => i.quantity > 0)
    );
  }, [showToast]);

  const removeFromCart = useCallback((id, unitId) => {
    setCart((prev) => prev.filter((i) => !cartLineMatch(i, id, unitId)));
  }, []);

  const clearCart = useCallback(() => {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem('tongstore_cart', '[]');
      } catch {
        /* ignore */
      }
    }
    setCart([]);
    setIsCartOpen(false);
  }, []);

  const handleCheckout = useCallback(async () => {
    if (!cart.length) return;
    const missingUnit = cart.some((i) => !i.unitId);
    if (missingUnit) {
      showToast('Giỏ hàng có sản phẩm thiếu mã đơn vị. Vui lòng xóa và thêm lại.');
      return;
    }
    setIsCartOpen(false);
    // Navigate to checkout page — user fills address + confirms there
    router.push('/thanh-toan');
  }, [cart, showToast, router]);

  const openCart  = useCallback(() => setIsCartOpen(true),  []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);

  return (
    <StoreContext.Provider value={{
      siteSettings,
      // Cart
      cartEnabled,
      cart, cartTotal, cartCount, isCartOpen, isSubmitting,
      addToCart, updateQuantity, removeFromCart, clearCart, handleCheckout,
      openCart, closeCart,
      onCartClick: openCart,
      // Wishlist
      wishlist, wishlistCount: wishlist.length, isWishOpen,
      toggleWishlist, isWishlisted,
      openWishlist, closeWishlist,
      onWishlistClick: openWishlist,
      // Toast
      toast, showToast,
    }}>
      {children}

      <CartDrawer
        isOpen={cartEnabled && isCartOpen}
        cart={cart}
        cartTotal={cartTotal}
        onClose={closeCart}
        onUpdateQuantity={updateQuantity}
        onRemove={removeFromCart}
        onCheckout={handleCheckout}
        isSubmitting={isSubmitting}
      />
      <WishlistDrawer
        isOpen={isWishOpen}
        wishlist={wishlist}
        onClose={closeWishlist}
        onToggleWishlist={toggleWishlist}
        onCardClick={(p) => {
          const path = getProductPath(p);
          if (path) router.push(path);
          closeWishlist();
        }}
        onAddToCart={addToCart}
        cartEnabled={cartEnabled}
      />
      <Toast show={toast.show} message={toast.message} />
    </StoreContext.Provider>
  );
}

/**
 * Hook to access the shared store state from any page / component.
 * All non-admin shop pages share ONE store instance.
 */
export function useStoreContext() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStoreContext must be used inside <StoreShellProvider>');
  }
  return ctx;
}
