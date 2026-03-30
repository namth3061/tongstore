/**
 * ProductRepository
 * Implements IProductRepository using the Next.js API client (fetch).
 * FastAPI URL is hidden behind Next.js /api routes.
 */
import apiClient from '../api/apiClient';
import { IProductRepository } from '../../domain/interfaces/IProductRepository';

export class ProductRepository extends IProductRepository {
  /**
   * @param {Object} [filters]
   * @param {string|null}  filters.category
   * @param {string|null}  filters.brand
   * @param {string|null}  filters.search
   * @param {number|null}  filters.priceMin
   * @param {number|null}  filters.priceMax
   * @param {string|null}  filters.sort  - price_asc | price_desc | name_asc | newest
   * @param {number}       [page=1]
   * @param {number}       [pageSize=12]
   */
  async getProducts(filters = {}, page = 1, pageSize = 12) {
    const result = await apiClient.getProducts(filters, page, pageSize);
    return {
      products:   result.products ?? [],
      total:      result.total ?? 0,
      page:       result.page ?? page,
      pageSize:   result.page_size ?? pageSize,
      totalPages: result.total_pages ?? 1,
    };
  }

  async getProduct(id) {
    return apiClient.getProduct(id);
  }

  async getRelatedProducts(id, limit = 20) {
    return apiClient.getRelatedProducts(id, limit);
  }

  async getCategories() {
    return apiClient.getCategories();
  }

  async getSlides() {
    return apiClient.getSlides();
  }
}

export const productRepository = new ProductRepository();
