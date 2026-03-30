/**
 * TongStore — Root App Component
 * =======================================================
 * Architecture: Clean Architecture + React Router
 *
 *   Domain         → entities, interfaces (contracts)
 *   Data           → apiClient (axios), repositories
 *   Presentation   → hooks, components, pages
 *   Shared         → utils (formatters)
 *
 * Routing:
 *   /                  → HomePage
 *   /products          → ProductListPage
 *   /san-pham/:slug    → ProductDetailPage
 *   /account           → placeholder (đăng nhập sắp tới)
 * =======================================================
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, Link } from 'react-router-dom';

import { useProducts } from './presentation/hooks/useProducts';
import { useCart }     from './presentation/hooks/useCart';
import { useWishlist } from './presentation/hooks/useWishlist';

import Header          from './presentation/components/Header';
import CartDrawer      from './presentation/components/CartDrawer';
import WishlistDrawer  from './presentation/components/WishlistDrawer';
import Toast           from './presentation/components/Toast';
import Footer          from './presentation/components/Footer';
import HomePage        from './presentation/pages/HomePage';
import ProductListPage  from './presentation/pages/ProductListPage';
import ProductDetailPage from './presentation/pages/ProductDetailPage';

// ── Inner layout — has access to router hooks ─────────────────────────────────
function AppLayout() {
  const navigate = useNavigate();
  const [isCartOpen,     setIsCartOpen]    = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isScrolled,     setIsScrolled]   = useState(false);
  const [userLocation,   setUserLocation] = useState('Đang định vị...');
  const [toast,          setToast]        = useState({ show: false, message: '' });
  const toastTimeoutRef = useRef(null);

  // ── Global data ────────────────────────────────────────────────────────────
  const { products, categories, slides, loading, error, refetch } = useProducts();

  const showToast = useCallback((message) => {
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    setToast({ show: true, message });
    toastTimeoutRef.current = setTimeout(() => setToast({ show: false, message: '' }), 3000);
  }, []);

  const { wishlist, toggleWishlist, isWishlisted } = useWishlist(showToast);

  // ── Checkout Success Handler ───────────────────────────────────────────────
  const onCheckoutSuccess = useCallback(() => {
    showToast('Cảm ơn quý khách đã đặt hàng. Store sẽ liên hệ với bạn sớm nhất.');
    navigate('/');
  }, [showToast, navigate]);

  const {
    cart, cartTotal, cartCount, isSubmitting,
    addToCart, updateQuantity, removeFromCart, checkout,
  } = useCart(showToast, onCheckoutSuccess);

  // ── Geo-location ──────────────────────────────────────────────────────────
  useEffect(() => {
    const fetchLocation = async () => {
      try {
        const res  = await fetch('https://get.geojs.io/v1/ip/geo.json');
        const data = await res.json();
        setUserLocation(
          data.city && data.region
            ? `${data.city}, ${data.region}`
            : data.country ?? 'Chọn địa chỉ giao hàng'
        );
      } catch {
        setUserLocation('Chọn địa chỉ giao hàng');
      }
    };
    fetchLocation();
  }, []);

  // ── Scroll detection ──────────────────────────────────────────────────────
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 20);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // ── Checkout ───────────────────────────────────────────────────────────────
  const handleCheckout = useCallback(async () => {
    setIsCartOpen(false);
    try {
      await checkout();
    } catch {
      // error already shown via toast inside useCart
    }
  }, [checkout]);

  // ── Navigation helpers ──────────────────────────────────────────────────
  const handleCardClick = useCallback((product) => {
    const productPath = product.slug || product.id;
    if (!productPath) return;
    navigate(`/san-pham/${productPath}`);
  }, [navigate]);

  return (
    <div className="font-sans text-zinc-900 bg-[#f5f5fa] min-h-screen overflow-x-hidden">

      {/* ── Header ─────────────────────────────────────────────────────── */}
      <Header
        isScrolled={isScrolled}
        userLocation={userLocation}
        cartCount={cartCount}
        wishlistCount={wishlist.length}
        onCartClick={() => setIsCartOpen(true)}
        onWishlistClick={() => setIsWishlistOpen(true)}
      />

      {/* ── Page Content ───────────────────────────────────────────────── */}
      <main className="pt-[140px] md:pt-[150px] lg:pt-[176px] pb-16">
        {loading && (
          <div className="flex justify-center items-center py-20">
            <div className="w-10 h-10 border-4 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {error && !loading && (
          <div className="text-center py-20">
            <p className="text-red-500 font-medium mb-4">Lỗi: {error}</p>
            <button onClick={refetch} className="px-6 py-2 bg-[#00ab56] text-white rounded-lg font-semibold">
              Thử lại
            </button>
          </div>
        )}

        {!loading && !error && (
          <Routes>
            <Route
              path="/"
              element={
                <HomePage
                  slides={slides}
                  categories={categories}
                  products={products}
                  isWishlisted={isWishlisted}
                  onCardClick={handleCardClick}
                  onAddToCart={addToCart}
                  onToggleWishlist={toggleWishlist}
                  onNewsletterSubmit={() => showToast('Chào mừng bạn đến với TongStore!')}
                />
              }
            />
            <Route
              path="/products"
              element={
                <ProductListPage
                  categories={categories}
                  isWishlisted={isWishlisted}
                  onCardClick={handleCardClick}
                  onAddToCart={addToCart}
                  onToggleWishlist={toggleWishlist}
                />
              }
            />
            <Route
              path="/san-pham/:slug"
              element={
                <ProductDetailPage
                  onAddToCart={(product, size) => {
                    addToCart(product, size);
                    setIsCartOpen(true);
                  }}
                  onToggleWishlist={toggleWishlist}
                  isWishlisted={isWishlisted}
                  onRelatedClick={handleCardClick}
                  onBuyNow={(product, size) => {
                    addToCart(product, size);
                    navigate('/thanh-toan');
                  }}
                />
              }
            />
            <Route
              path="/account"
              element={
                <div className="max-w-lg mx-auto px-4 py-24 text-center">
                  <h1 className="text-xl font-bold text-gray-900 mb-2">Tài khoản</h1>
                  <p className="text-gray-600 text-sm">
                    Đăng nhập và quản lý đơn hàng sẽ có trong bản cập nhật tới.
                  </p>
                  <Link to="/" className="inline-block mt-6 text-[#00ab56] font-medium hover:underline">
                    Về trang chủ
                  </Link>
                </div>
              }
            />
          </Routes>
        )}
      </main>

      {/* ── Footer ─────────────────────────────────────────────────────── */}
      <Footer />

      {/* ── Drawers ────────────────────────────────────────────────────── */}
      <CartDrawer
        isOpen={isCartOpen}
        cart={cart}
        cartTotal={cartTotal}
        onClose={() => setIsCartOpen(false)}
        onUpdateQuantity={updateQuantity}
        onRemove={removeFromCart}
        onCheckout={handleCheckout}
        isSubmitting={isSubmitting}
      />

      <WishlistDrawer
        isOpen={isWishlistOpen}
        wishlist={wishlist}
        onClose={() => setIsWishlistOpen(false)}
        onToggleWishlist={toggleWishlist}
        onCardClick={handleCardClick}
        onAddToCart={addToCart}
      />

      {/* ── Toast ──────────────────────────────────────────────────────── */}
      <Toast show={toast.show} message={toast.message} />
    </div>
  );
}

// ── Root — wraps everything with BrowserRouter ─────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <AppLayout />
    </BrowserRouter>
  );
}
