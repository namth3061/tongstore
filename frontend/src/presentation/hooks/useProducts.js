/**
 * useProducts Hook
 * Fetches and manages products, categories, and slides.
 */
import { useState, useEffect, useCallback } from 'react';
import { productRepository } from '../../data/repositories/ProductRepository';
import { CATEGORY_IDS } from '../../domain/entities/Product';

export function useProducts() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [productsData, categoriesData, slidesData] = await Promise.all([
        productRepository.getProducts(),
        productRepository.getCategories(),
        productRepository.getSlides(),
      ]);
      setProducts(productsData);
      setCategories(categoriesData);
      setSlides(slidesData);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  /**
   * Returns products grouped by category id.
   * @returns {Record<string, import('../../domain/entities/Product').Product[]>}
   */
  const getProductsByCategory = useCallback((categoryId) => {
    return products.filter((p) => p.category === categoryId);
  }, [products]);

  /**
   * Returns a single product by id.
   */
  const getProductById = useCallback((id) => {
    return products.find((p) => p.id === Number(id));
  }, [products]);

  return {
    products,
    categories,
    slides,
    loading,
    error,
    getProductsByCategory,
    getProductById,
    refetch: fetchAll,
  };
}
