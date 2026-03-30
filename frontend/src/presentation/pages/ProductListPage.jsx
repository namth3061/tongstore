/**
 * ProductListPage
 * Full product listing page with:
 *   - Responsive filter sidebar (left / drawer on mobile)
 *   - Search bar
 *   - Sort dropdown
 *   - Product grid with pagination
 */
import { useState, useEffect, useRef } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';

import { useProductFilters } from '../hooks/useProductFilters';
import FilterSidebar  from '../components/FilterSidebar';
import ProductCard    from '../components/ProductCard';

function ScrollSentinel({ onIntersect, hasMore }) {
  const observerRef = useRef(null);

  useEffect(() => {
    if (!hasMore) return;
    const el = observerRef.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) onIntersect();
      },
      { rootMargin: '200px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, onIntersect]);

  if (!hasMore) return null;

  return <div ref={observerRef} className="h-4" />;
}

export default function ProductListPage({
  categories = [],
  isWishlisted,
  onCardClick,
  onAddToCart,
  onToggleWishlist,
}) {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [localSearch, setLocalSearch] = useState('');
  const [searchParams] = useSearchParams();

  const {
    products,
    total,
    totalPages,
    loading,
    loadingMore,
    error,
    availableBrands,
    filters,
    setCategory,
    setBrand,
    setSearch,
    setSort,
    setPriceRange,
    setPage,
    clearFilters,
    hasActiveFilters,
    SORT_OPTIONS,
    refetch,
  } = useProductFilters(categories);

  // Sync local search input with URL
  useEffect(() => {
    setLocalSearch(filters.search || '');
  }, [filters.search]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setSearch(localSearch.trim() || null);
  };

  const breadcrumbTitle = categories.find((c) => c.id === filters.category)?.title || 'Tất cả sản phẩm';

  return (
    <div className="max-w-[1600px] mx-auto px-4 sm:px-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-2 text-sm text-gray-500 mb-6">
        <Link to="/" className="hover:text-[#00ab56]">Trang chủ</Link>
        <span>/</span>
        <span className="text-gray-900 font-medium">{breadcrumbTitle}</span>
      </nav>

      {/* Page Title + Active Filter Tags */}
      <div className="flex flex-wrap items-center gap-2 mb-4">
        <h1 className="text-2xl font-bold text-gray-900">{breadcrumbTitle}</h1>
        {hasActiveFilters && (
          <span className="text-sm text-gray-500 ml-2">
            ({total} sản phẩm)
          </span>
        )}
      </div>

      {/* Active filter chips */}
      {hasActiveFilters && (
        <div className="flex flex-wrap gap-2 mb-4">
          {filters.category && (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#00ab56]/10 text-[#00ab56] rounded-full text-sm">
              {categories.find((c) => c.id === filters.category)?.title || filters.category}
              <button onClick={() => setCategory(null)}><X size={12} /></button>
            </span>
          )}
          {filters.brand && (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#00ab56]/10 text-[#00ab56] rounded-full text-sm">
              {filters.brand}
              <button onClick={() => setBrand(null)}><X size={12} /></button>
            </span>
          )}
          {(filters.priceMin != null || filters.priceMax != null) && (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#00ab56]/10 text-[#00ab56] rounded-full text-sm">
              {filters.priceMin ? `${(filters.priceMin / 1e6).toFixed(0)}M` : '0'} –
              {filters.priceMax ? `${(filters.priceMax / 1e6).toFixed(0)}M` : '∞'}
              <button onClick={() => setPriceRange(null, null)}><X size={12} /></button>
            </span>
          )}
          {filters.search && (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-[#00ab56]/10 text-[#00ab56] rounded-full text-sm">
              "{filters.search}"
              <button onClick={() => setSearch(null)}><X size={12} /></button>
            </span>
          )}
          <button onClick={clearFilters} className="text-xs text-red-500 hover:underline ml-1">
            Xóa tất cả
          </button>
        </div>
      )}

      {/* Toolbar: Search + Sort + Filter toggle */}
      <div className="flex items-center gap-3 mb-6">
        {/* Search */}
        <form onSubmit={handleSearchSubmit} className="flex-1 max-w-md flex items-center bg-white border border-gray-300 rounded-lg overflow-hidden focus-within:border-[#00ab56]">
          <div className="pl-3 pr-2 text-gray-400"><Search size={16} /></div>
          <input
            type="text"
            placeholder="Tìm tên hoặc thương hiệu…"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            className="flex-1 py-2 bg-transparent outline-none text-sm"
          />
          {localSearch && (
            <button type="button" onClick={() => { setLocalSearch(''); setSearch(null); }} className="px-2 text-gray-400 hover:text-gray-600">
              <X size={14} />
            </button>
          )}
          <button type="submit" className="px-4 py-2 bg-[#00ab56] text-white text-sm font-medium hover:bg-[#008a45] transition-colors">
            Tìm
          </button>
        </form>

        {/* Sort */}
        <select
          value={filters.sort}
          onChange={(e) => setSort(e.target.value)}
          className="px-3 py-2 bg-white border border-gray-300 rounded-lg text-sm text-gray-700 outline-none focus:border-[#00ab56] cursor-pointer"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>{opt.label}</option>
          ))}
        </select>

        {/* Filter toggle (mobile) */}
        <button
          onClick={() => setIsFilterOpen(true)}
          className="flex items-center gap-1.5 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:border-[#00ab56] hover:text-[#00ab56] transition-colors md:hidden"
        >
          <SlidersHorizontal size={16} />
          Lọc
          {hasActiveFilters && (
            <span className="w-5 h-5 bg-[#00ab56] text-white text-[10px] rounded-full flex items-center justify-center">!</span>
          )}
        </button>
      </div>

      {/* Main Layout: Sidebar + Grid */}
      <div className="flex gap-6">
        {/* Filter Sidebar */}
        <FilterSidebar
          filters={filters}
          categories={categories}
          availableBrands={availableBrands}
          onCategoryChange={setCategory}
          onBrandChange={setBrand}
          onPriceRangeChange={setPriceRange}
          onClear={clearFilters}
          hasActiveFilters={hasActiveFilters}
          isOpen={isFilterOpen}
          onClose={() => setIsFilterOpen(false)}
        />

        {/* Product Grid */}
        <div className="flex-1 min-w-0">
          {/* Loading */}
          {loading && (
            <div className="flex justify-center py-16">
              <div className="w-10 h-10 border-4 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
            </div>
          )}

          {/* Error */}
          {error && !loading && (
            <div className="text-center py-16">
              <p className="text-red-500 font-medium mb-4">Lỗi: {error}</p>
              <button onClick={refetch} className="px-6 py-2 bg-[#00ab56] text-white rounded-lg font-semibold">
                Thử lại
              </button>
            </div>
          )}

          {/* Empty */}
          {!loading && !error && products.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <h3 className="text-lg font-bold text-gray-900 mb-2">Không tìm thấy sản phẩm</h3>
              <p className="text-gray-500 mb-6">Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm</p>
              <button onClick={clearFilters} className="px-6 py-2 bg-[#00ab56] text-white rounded-lg font-semibold">
                Xóa bộ lọc
              </button>
            </div>
          )}

          {/* Grid */}
          {!loading && !error && products.length > 0 && (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                {products.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={product}
                    isWishlisted={isWishlisted(product.id)}
                    onCardClick={onCardClick}
                    onAddToCart={onAddToCart}
                    onToggleWishlist={onToggleWishlist}
                  />
                ))}
              </div>

              {/* Load more indicator */}
              {loadingMore && (
                <div className="flex justify-center py-8">
                  <div className="w-8 h-8 border-4 border-[#00ab56] border-t-transparent rounded-full animate-spin" />
                </div>
              )}

              {/* Sentinel: triggers next page load */}
              <ScrollSentinel
                hasMore={filters.page < totalPages}
                onIntersect={() => setPage(filters.page + 1)}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
