/**
 * Homepage — renders the main TongStore page (slider + products + about).
 * Cart, wishlist, toast state comes from the shared StoreShellProvider (root layout).
 * Each page only manages its own data-fetching concerns.
 */
'use client';

import { useState, useEffect, useCallback } from 'react';
import { useRouter } from 'next/navigation';

import HeroSlider     from '@/components/HeroSlider';
import ProductSection from '@/components/ProductSection';
import AboutSection   from '@/components/AboutSection';
import StoreShell     from '@/components/StoreShell';

import { apiClient, normalizeStoreProduct } from '@/lib/api';
import { getProductPath } from '@/lib/productPath';
import { useStoreContext } from '@/presentation/contexts/StoreShellProvider';

const HOME_CACHE_KEY = 'tongstore_home_cache_v1';

export default function HomePage() {
  const router = useRouter();
  const {
    cartCount, wishlistCount,
    openCart, openWishlist,
    addToCart, toggleWishlist, isWishlisted,
  } = useStoreContext();

  // ── Page data ───────────────────────────────────────────────────────────────
  const [slides,     setSlides]     = useState([]);
  const [categories, setCategories] = useState([]);
  const [products,   setProducts]   = useState([]);
  const [aboutContent, setAboutContent] = useState({ shortDescription: '', description: '', imageUrl: '' });
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);

  useEffect(() => {
    let isMounted = true;
    let hasCachedData = false;

    // Client-side cache for instant render on back navigation
    try {
      const raw = sessionStorage.getItem(HOME_CACHE_KEY);
      if (raw) {
        const cached = JSON.parse(raw);
        const cs = Array.isArray(cached.slides) ? cached.slides : [];
        const cc = Array.isArray(cached.categories) ? cached.categories : [];
        const cp = Array.isArray(cached.products) ? cached.products.map(normalizeStoreProduct) : [];
        setSlides(cs); setCategories(cc); setProducts(cp);
        hasCachedData = Boolean(cs.length || cc.length || cp.length);
      }
    } catch { /* ignore malformed cache */ }

    const loadData = async () => {
      const [slideData, catData, prodData] = await Promise.all([
        apiClient.getSlides(),
        apiClient.getCategories(),
        apiClient.getProducts({}, 1, 50),
      ]).catch((e) => { if (!hasCachedData && isMounted) setError(e.message); return [{}, {}, {}]; });

      if (!isMounted) return;
      const ns = slideData?.slides     ?? [];
      const nc = catData?.categories   ?? [];
      const rawProducts = prodData?.data ?? prodData?.products ?? [];
      const np = rawProducts.map(normalizeStoreProduct);
      setSlides(ns); setCategories(nc); setProducts(np);
      setLoading(false);

      try {
        sessionStorage.setItem(HOME_CACHE_KEY, JSON.stringify({ slides: ns, categories: nc, products: np }));
      } catch { /* ignore storage errors */ }

      const aboutData = await apiClient.getSettingsByGroup('about').catch(() => null);
      if (!isMounted) return;
      const abMap = Object.fromEntries((aboutData?.data ?? []).map((s) => [s.key, s.value ?? '']));
      setAboutContent({
        shortDescription: abMap.about_short_description ?? '',
        description:       abMap.about_us              ?? '',
        imageUrl:          abMap.about_image_url       ?? '',
      });
    };

    loadData();
    return () => { isMounted = false; };
  }, []);

  const getByCategory = useCallback((id) => products.filter((p) => p.category_id === id), [products]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-12 h-12 border-4 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <StoreShell
      headerProps={{
        cartCount,
        wishlistCount,
        onCartClick: openCart,
        onWishlistClick: openWishlist,
      }}
    >
      <main className="pt-[140px] md:pt-[150px] lg:pt-[176px] pb-16">
        {error ? (
          <div className="text-center py-20">
            <p className="text-red-500 mb-4">Lỗi: {error}</p>
            <button onClick={() => window.location.reload()} className="px-6 py-2 bg-[#00ab56] text-white rounded-lg">Thử lại</button>
          </div>
        ) : (
          <>
            <HeroSlider slides={slides} />
            <ProductSection
              categories={categories}
              getProductsByCategory={getByCategory}
              isWishlisted={isWishlisted}
              onCardClick={(p) => { const path = getProductPath(p); if (path) router.push(path); }}
              onAddToCart={addToCart}
              onToggleWishlist={toggleWishlist}
            />
            <AboutSection
              shortDescription={aboutContent.shortDescription}
              description={aboutContent.description}
              imageUrl={aboutContent.imageUrl}
              onNewsletterSubmit={() => {}}
            />
          </>
        )}
      </main>
    </StoreShell>
  );
}
