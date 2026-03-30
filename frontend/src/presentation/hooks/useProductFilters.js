/**
 * useProductFilters Hook
 * Manages filter/sort/pagination state for the product list page.
 * Syncs with URL query params so filters are bookmarkable & shareable.
 */
import { useState, useCallback, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { productRepository } from '../../data/repositories/ProductRepository';

const DEFAULT_PAGE_SIZE = 12;

const SORT_OPTIONS = [
  { value: 'newest',     label: 'Mới nhất' },
  { value: 'price_asc',  label: 'Giá: Thấp → Cao' },
  { value: 'price_desc', label: 'Giá: Cao → Thấp' },
  { value: 'name_asc',   label: 'Tên: A → Z' },
];

const PRICE_RANGES = [
  { label: 'Tất cả',        min: null, max: null },
  { label: 'Dưới 2 triệu', min: null, max: 2000000 },
  { label: '2 – 5 triệu',  min: 2000000, max: 5000000 },
  { label: '5 – 10 triệu', min: 5000000, max: 10000000 },
  { label: 'Trên 10 triệu',min: 10000000, max: null },
];

export function useProductFilters(categories = []) {
  const [searchParams, setSearchParams] = useSearchParams();

  // ── Parse filters from URL ─────────────────────────────────────────────────
  const filters = {
    category:   searchParams.get('category')   || null,
    brand:      searchParams.get('brand')      || null,
    search:     searchParams.get('q')          || null,
    priceMin:   searchParams.get('price_min')  ? Number(searchParams.get('price_min')) : null,
    priceMax:   searchParams.get('price_max')  ? Number(searchParams.get('price_max')) : null,
    sort:       searchParams.get('sort')       || 'newest',
    page:       Number(searchParams.get('page') || 1),
  };

  // ── Data state ────────────────────────────────────────────────────────────
  const [products,  setProducts]  = useState([]);
  const [total,     setTotal]    = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading,   setLoading]   = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error,     setError]     = useState(null);

  // ── Derived: all unique brands from current results ───────────────────────
  const [availableBrands, setAvailableBrands] = useState([]);

  // ── Fetch products ────────────────────────────────────────────────────────
  const fetchProducts = useCallback(async () => {
    const isFirstPage = filters.page === 1;
    if (isFirstPage) {
      setLoading(true);
    } else {
      setLoadingMore(true);
    }
    setError(null);
    try {
      const result = await productRepository.getProducts(
        {
          category: filters.category,
          brand:    filters.brand,
          search:   filters.search,
          priceMin: filters.priceMin,
          priceMax: filters.priceMax,
          sort:     filters.sort,
        },
        filters.page,
        DEFAULT_PAGE_SIZE
      );

      setProducts((prev) =>
        isFirstPage ? result.products : [...prev, ...result.products]
      );
      setTotal(result.total);
      setTotalPages(result.totalPages);

      // Extract unique brands from results
      const brands = [...new Set(result.products.map((p) => p.brand))].sort();
      setAvailableBrands(brands);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [filters.category, filters.brand, filters.search, filters.priceMin, filters.priceMax, filters.sort, filters.page]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // ── Update URL helper ─────────────────────────────────────────────────────
  const updateFilters = useCallback((updates) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      // Reset to page 1 when filters change (except page itself)
      const resetsPage = Object.keys(updates).some(
        (k) => k !== 'page' && updates[k] !== filters[k]
      );
      if (resetsPage) next.set('page', '1');

      Object.entries(updates).forEach(([key, value]) => {
        const urlKey = key === 'search' ? 'q' : key;
        if (value == null || value === '' || value === 'newest') {
          next.delete(urlKey);
        } else {
          next.set(urlKey, String(value));
        }
      });
      return next;
    });
  }, [filters, setSearchParams]);

  // ── Individual filter setters ────────────────────────────────────────────
  const setCategory  = (v) => updateFilters({ category: v });
  const setBrand     = (v) => updateFilters({ brand: v });
  const setSearch    = (v) => updateFilters({ search: v });
  const setSort      = (v) => updateFilters({ sort: v });
  const setPriceRange = (min, max) => updateFilters({ priceMin: min, priceMax: max });
  const setPage      = (v) => updateFilters({ page: v });
  const clearFilters = () => setSearchParams({});

  const hasActiveFilters =
    !!filters.category || !!filters.brand || !!filters.search ||
    filters.priceMin != null || filters.priceMax != null ||
    filters.sort !== 'newest';

  return {
    // data
    products,
    total,
    totalPages,
    loading,
    loadingMore,
    error,
    availableBrands,
    // current filter values
    filters,
    // filter helpers
    setCategory,
    setBrand,
    setSearch,
    setSort,
    setPriceRange,
    setPage,
    clearFilters,
    hasActiveFilters,
    // constants
    SORT_OPTIONS,
    PRICE_RANGES,
    // refetch
    refetch: fetchProducts,
  };
}
