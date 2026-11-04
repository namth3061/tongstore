'use client';

import { useState, useEffect, useCallback, useRef, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Search, SlidersHorizontal, X, ChevronLeft, ChevronRight } from 'lucide-react';

import ProductCard    from '@/components/ProductCard';
import Pagination    from '@/components/Pagination';
import StoreShell    from '@/components/StoreShell';

import { apiClient, normalizeStoreProduct } from '@/lib/api';
import { getProductPath }   from '@/lib/productPath';
import { useStoreContext } from '@/presentation/contexts/StoreShellProvider';

const SORT_OPTIONS = [
  { value: 'newest',    label: 'Mới nhất' },
  { value: 'price_asc',  label: 'Giá: Thấp → Cao' },
  { value: 'price_desc', label: 'Giá: Cao → Thấp' },
  { value: 'name_asc',   label: 'Tên: A → Z' },
];

const PRICE_RANGES = [
  { label: 'Tất cả',          min: null, max: null },
  { label: 'Dưới 2 triệu',   min: null, max: 2000000 },
  { label: '2 – 5 triệu',    min: 2000000, max: 5000000 },
  { label: '5 – 10 triệu',   min: 5000000, max: 10000000 },
  { label: 'Trên 10 triệu',  min: 10000000, max: null },
];

function FilterSection({ title, children, defaultOpen = true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-b border-gray-100 last:border-0">
      <button onClick={() => setOpen((p) => !p)}
        className="w-full flex items-center justify-between py-2 text-sm font-semibold text-gray-800 hover:text-[#00ab56]">
        {title}
        <span className="text-xs">{open ? '▲' : '▼'}</span>
      </button>
      {open && <div className="pb-3 space-y-1">{children}</div>}
    </div>
  );
}

function RadioItem({ label, checked, onChange }) {
  return (
    <label className="flex items-center gap-2 cursor-pointer group">
      <input type="radio" checked={checked} onChange={onChange} className="accent-[#00ab56]" />
      <span className="text-sm text-gray-600 group-hover:text-gray-900">{label}</span>
    </label>
  );
}

function Chip({ label, onRemove }) {
  return (
    <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#00ab56]/10 text-[#00ab56] rounded-full text-sm">
      {label}
      <button onClick={onRemove}><X size={12}/></button>
    </span>
  );
}

const ALBUM_MAX_TILES = 5;

/** Mosaic spans per tile, so every photo count up to ALBUM_MAX_TILES fills the grid with no holes. */
function albumTileSpan(index, count) {
  if (count === 1) return 'col-span-2 md:col-span-4 row-span-2';
  if (index === 0 || count === 2) return 'col-span-2 row-span-2';
  if (count === 3 || (count === 4 && index === 1)) return 'col-span-2';
  return '';
}

function CategoryAlbum({ category }) {
  const [failedIds, setFailedIds] = useState([]);
  const [lightbox,  setLightbox]  = useState(null);

  const photos = (category.media ?? []).filter(
    (m) => m.is_active !== false && !failedIds.includes(m.id)
  );
  const count = photos.length;
  const tiles = photos.slice(0, ALBUM_MAX_TILES);
  // A photo failing while open shrinks the list, so clamp rather than index past the end.
  const current = lightbox === null || count === 0 ? null : Math.min(lightbox, count - 1);

  useEffect(() => {
    if (current === null) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowLeft')  setLightbox((current - 1 + count) % count);
      if (e.key === 'ArrowRight') setLightbox((current + 1) % count);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [current, count]);

  if (count === 0) return null;

  const markFailed = (id) => setFailedIds((prev) => [...prev, id]);
  const altFor = (photo) => photo.alt_text || category.title;

  return (
    <section aria-label={`Album ảnh ${category.title}`} className="mb-6 p-4 rounded-2xl bg-gradient-to-r from-emerald-50/70 via-teal-50/40 to-white border border-emerald-100 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2">
          <span className="text-xl">📸</span>
          <h2 className="text-base sm:text-lg font-bold text-gray-900">
            Album ảnh danh mục: <span className="text-[#00ab56]">{category.title}</span>
          </h2>
        </div>
        <span className="text-xs font-semibold bg-[#00ab56] text-white px-3 py-1 rounded-full shadow-sm">
          {count} ảnh bộ sưu tập
        </span>
      </div>
      <div className="grid grid-cols-2 md:grid-cols-4 auto-rows-[110px] sm:auto-rows-[140px] lg:auto-rows-[170px] gap-2 sm:gap-3">
        {tiles.map((photo, i) => {
          const hidden = i === ALBUM_MAX_TILES - 1 ? count - ALBUM_MAX_TILES : 0;
          return (
            <button key={photo.id} type="button" onClick={() => setLightbox(i)}
              aria-label={`Xem ảnh ${i + 1} trong ${count}`}
              className={`relative group overflow-hidden rounded-xl bg-gray-100 ${albumTileSpan(i, tiles.length)}`}>
              <img src={photo.url} alt={altFor(photo)} loading="lazy" onError={() => markFailed(photo.id)}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
              {hidden > 0 && (
                <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-white text-xl font-bold">
                  +{hidden}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {current !== null && (
        <div role="dialog" aria-modal="true" aria-label={`Album ảnh ${category.title}`}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 p-4">
          <button type="button" onClick={() => setLightbox(null)} aria-label="Đóng"
            className="absolute top-4 right-4 p-2 text-white/80 hover:text-white">
            <X size={28} />
          </button>
          {count > 1 && (
            <button type="button" aria-label="Ảnh trước"
              onClick={(e) => { e.stopPropagation(); setLightbox((current - 1 + count) % count); }}
              className="absolute left-2 sm:left-4 p-2 text-white/80 hover:text-white">
              <ChevronLeft size={36} />
            </button>
          )}
          <img src={photos[current].url} alt={altFor(photos[current])}
            onClick={(e) => e.stopPropagation()} onError={() => markFailed(photos[current].id)}
            className="max-w-[calc(100%-6rem)] max-h-[85vh] object-contain rounded-lg" />
          {count > 1 && (
            <button type="button" aria-label="Ảnh sau"
              onClick={(e) => { e.stopPropagation(); setLightbox((current + 1) % count); }}
              className="absolute right-2 sm:right-4 p-2 text-white/80 hover:text-white">
              <ChevronRight size={36} />
            </button>
          )}
          <p className="absolute bottom-4 left-0 right-0 text-center text-sm text-white/80">
            {current + 1} / {count}
          </p>
        </div>
      )}
    </section>
  );
}

function ProductsContent({
  cartCount, addToCart, wishlistCount,
  toggleWishlist, isWishlisted,
}) {
  const router       = useRouter();
  const searchParams = useSearchParams();

  const [categories, setCategories] = useState([]);
  const [products,   setProducts]   = useState([]);
  const [total,      setTotal]      = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading,    setLoading]    = useState(true);
  const [error,      setError]      = useState(null);
  const [brands,     setBrands]     = useState([]);

  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [localSearch,  setLocalSearch]  = useState(searchParams.get('q') || '');

  const filters = {
    category:  searchParams.get('category') || null,
    brand:     searchParams.get('brand')    || null,
    search:    searchParams.get('q')         || null,
    priceMin:  searchParams.get('price_min') ? Number(searchParams.get('price_min')) : null,
    priceMax:  searchParams.get('price_max') ? Number(searchParams.get('price_max')) : null,
    sort:      searchParams.get('sort') || 'newest',
    page:      Number(searchParams.get('page') || 1),
  };

  // Fetch categories once
  useEffect(() => {
    apiClient.getCategories()
      .then((d) => {
        const list = Array.isArray(d) ? d : (d.categories ?? d.data ?? []);
        setCategories(
          list.map((c) => ({
            ...c,
            id: String(c.id),
            slug: c.slug || String(c.id),
            title: c.name || c.title || c.id,
            media: c.media || [],
          }))
        );
      })
      .catch(() => {});
  }, []);

  // Fetch products
  const fetchProducts = useCallback(() => {
    setLoading(true);
    setError(null);
    apiClient.getProducts(
      { category_id: filters.category, brand: filters.brand, search: filters.search,
        price_min: filters.priceMin, price_max: filters.priceMax, sort: filters.sort },
      filters.page, 12
    )
      .then((result) => {
        const rawList = result.data ?? result.products ?? [];
        const mapped = rawList.map(normalizeStoreProduct);
        setProducts(mapped);
        setTotal(result.total ?? 0);
        setTotalPages(result.total_pages ?? 1);
        setBrands([...new Set(mapped.map((p) => p.brand))].sort());
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [filters.category, filters.brand, filters.search, filters.priceMin,
      filters.priceMax, filters.sort, filters.page]);

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  // Update URL
  const updateFilters = useCallback((updates) => {
    const params = new URLSearchParams(searchParams.toString());
    const resetsPage = Object.keys(updates).some(
      (k) => k !== 'page' && updates[k] !== filters[k]
    );
    if (resetsPage) params.set('page', '1');
    Object.entries(updates).forEach(([k, v]) => {
      const key = k === 'search' ? 'q' : k;
      if (v == null || v === '' || v === 'newest') params.delete(key);
      else params.set(key, String(v));
    });
    router.push(`/san-pham?${params.toString()}`, { scroll: false });
  }, [router, searchParams, filters]);

  const hasActive = !!filters.category || !!filters.brand || !!filters.search
    || filters.priceMin != null || filters.priceMax != null || filters.sort !== 'newest';

  const clearFilters = () => router.push('/san-pham');

  const selectedCategory = categories.find((c) => c.id === filters.category || c.slug === filters.category);
  const activeCategoryForAlbum = selectedCategory || categories.find((c) => (c.media || []).length > 0) || categories[0];
  const catTitle    = selectedCategory?.title || 'Tất cả sản phẩm';
  const selPriceIdx = PRICE_RANGES.findIndex(
    (r) => r.min === filters.priceMin && r.max === filters.priceMax
  );

  return (
    <main className="pt-[140px] md:pt-[150px] lg:pt-[176px] pb-16 max-w-[1600px] mx-auto px-4 sm:px-6 bg-white">

      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-500 mt-2 mb-4">
        <button type="button" onClick={() => router.push('/')} className="hover:text-[#00ab56]">Trang chủ</button>
        <span>/</span>
        <span className="text-gray-900 font-medium">{catTitle}</span>
      </nav>

      {/* Title */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <h1 className="text-2xl font-bold text-gray-900">{catTitle}</h1>
        {hasActive && <span className="text-sm text-gray-500">({total} sản phẩm)</span>}
      </div>

      {activeCategoryForAlbum && (
        <CategoryAlbum key={activeCategoryForAlbum.id} category={activeCategoryForAlbum} />
      )}

      {/* Active filter chips */}
      {hasActive && (
        <div className="flex flex-wrap gap-2 mb-4">
          {filters.category && <Chip label={categories.find((c) => c.id === filters.category)?.title} onRemove={() => updateFilters({ category: null })} />}
          {filters.brand    && <Chip label={filters.brand} onRemove={() => updateFilters({ brand: null })} />}
          {(filters.priceMin != null || filters.priceMax != null) && (
            <Chip label={`${filters.priceMin ? (filters.priceMin / 1e6).toFixed(0) + 'M' : '0'} – ${filters.priceMax ? (filters.priceMax / 1e6).toFixed(0) + 'M' : '∞'}`}
              onRemove={() => updateFilters({ priceMin: null, priceMax: null })} />
          )}
          {filters.search && <Chip label={`"${filters.search}"`} onRemove={() => updateFilters({ search: null })} />}
          <button onClick={clearFilters} className="text-xs text-red-500 hover:underline ml-1">Xóa tất cả</button>
        </div>
      )}

      {/* Toolbar */}
      <div className="flex items-center gap-3 mb-6">
        <form onSubmit={(e) => { e.preventDefault(); updateFilters({ search: localSearch || null }); }}
          className="flex-1 max-w-md flex items-center bg-white border border-gray-300 rounded-lg overflow-hidden focus-within:border-[#00ab56]">
          <div className="pl-3 pr-2 text-gray-400"><Search size={16}/></div>
          <input type="text" placeholder="Tìm tên hoặc thương hiệu…"
            value={localSearch} onChange={(e) => setLocalSearch(e.target.value)}
            className="flex-1 py-2 bg-transparent outline-none text-sm" />
          {localSearch && <button type="button" onClick={() => { setLocalSearch(''); updateFilters({ search: null }); }} className="px-2 text-gray-400"><X size={14}/></button>}
          <button type="submit" className="px-4 py-2 bg-[#00ab56] text-white text-sm font-medium hover:bg-[#008a45]">Tìm</button>
        </form>
        <select value={filters.sort} onChange={(e) => updateFilters({ sort: e.target.value })}
          className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm outline-none focus:border-[#00ab56]">
          {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
        <button onClick={() => setIsFilterOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium hover:border-[#00ab56] hover:text-[#00ab56] lg:hidden">
          <SlidersHorizontal size={16}/> Lọc {hasActive && <span className="w-5 h-5 bg-[#00ab56] text-white text-[10px] rounded-full flex items-center justify-center">!</span>}
        </button>
      </div>

      {/* Layout: sidebar + grid */}
      <div className="flex gap-6">
        {/* Desktop Sidebar */}
        <aside className="hidden lg:block w-56 shrink-0">
          <div className="sticky top-[180px] bg-white rounded-xl border border-gray-100 shadow-sm p-4 space-y-4">
            <FilterSection title="Danh mục">
              <RadioItem label="Tất cả" checked={!filters.category} onChange={() => updateFilters({ category: null })} />
              {categories.map((c) => (
                <RadioItem key={c.id} label={c.title} checked={filters.category === c.id || filters.category === c.slug} onChange={() => updateFilters({ category: c.slug || c.id })} />
              ))}
            </FilterSection>
            <FilterSection title="Khoảng giá">
              {PRICE_RANGES.map((r, i) => (
                <RadioItem key={i} label={r.label} checked={selPriceIdx === i} onChange={() => updateFilters({ priceMin: r.min, priceMax: r.max })} />
              ))}
            </FilterSection>
            {brands.length > 0 && (
              <FilterSection title="Thương hiệu" defaultOpen={false}>
                <div className="space-y-1 max-h-48 overflow-y-auto">
                  {brands.map((b) => (
                    <RadioItem key={b} label={b} checked={filters.brand === b}
                      onChange={() => updateFilters({ brand: filters.brand === b ? null : b })} />
                  ))}
                </div>
              </FilterSection>
            )}
            {hasActive && <button onClick={clearFilters} className="w-full text-xs text-red-500 hover:underline">Xóa lọc</button>}
          </div>
        </aside>

        {/* Product Grid */}
        <div className="flex-1 min-w-0">
          {loading && (
            <div className="flex justify-center py-16">
              <div className="w-10 h-10 border-4 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
            </div>
          )}
          {error && (
            <div className="text-center py-16">
              <p className="text-red-500 mb-4">Lỗi: {error}</p>
              <button onClick={fetchProducts} className="px-6 py-2 bg-[#00ab56] text-white rounded-lg">Thử lại</button>
            </div>
          )}
          {!loading && !error && products.length === 0 && (
            <div className="text-center py-20">
              <h3 className="text-lg font-bold mb-2">Không tìm thấy sản phẩm</h3>
              <button onClick={clearFilters} className="px-6 py-2 bg-[#00ab56] text-white rounded-lg">Xóa bộ lọc</button>
            </div>
          )}
          {!loading && !error && products.length > 0 && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                {products.map((p) => (
                  <ProductCard key={p.id} product={p} isWishlisted={isWishlisted(p.id)}
                    onCardClick={() => {
                      const path = getProductPath(p);
                      if (!path) return;
                      router.push(path);
                    }}
                    onAddToCart={addToCart} onToggleWishlist={toggleWishlist} />
                ))}
              </div>
              <Pagination page={filters.page} totalPages={totalPages} onChange={(p) => updateFilters({ page: p })} />
            </>
          )}
        </div>
      </div>
    </main>
  );
}

export default function ProductsPage() {
  const {
    cartCount, wishlistCount,
    addToCart, toggleWishlist, isWishlisted,
    openCart, openWishlist,
  } = useStoreContext();

  return (
    <StoreShell
      headerProps={{
        cartCount, wishlistCount,
        onCartClick: openCart,
        onWishlistClick: openWishlist,
      }}
    >
      <Suspense fallback={
        <div className="min-h-screen flex items-center justify-center pt-[140px]">
          <div className="w-10 h-10 border-4 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
        </div>
      }>
        <ProductsContent
          cartCount={cartCount}
          addToCart={addToCart}
          wishlistCount={wishlistCount}
          toggleWishlist={toggleWishlist}
          isWishlisted={isWishlisted}
        />
      </Suspense>
    </StoreShell>
  );
}
