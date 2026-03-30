/**
 * Product Repository Interface
 * Defines the contract that any product data source must implement.
 * This decouples the presentation layer from the data layer.
 */
export class IProductRepository {
  /**
   * @returns {Promise<import('../entities/Product').Product[]>}
   */
  async getProducts() { throw new Error('Not implemented'); }

  /**
   * @param {string} [category]
   * @param {string} [search]
   * @returns {Promise<import('../entities/Product').Product[]>}
   */
  async getProducts(category, search) { throw new Error('Not implemented'); }

  /**
   * @param {number} id
   * @returns {Promise<import('../entities/Product').Product>}
   */
  async getProduct(id) { throw new Error('Not implemented'); }

  /**
   * @param {number} id
   * @param {number} [limit]
   * @returns {Promise<import('../entities/Product').Product[]>}
   */
  async getRelatedProducts(id, limit) { throw new Error('Not implemented'); }

  /**
   * @returns {Promise<import('../entities/Product').Category[]>}
   */
  async getCategories() { throw new Error('Not implemented'); }

  /**
   * @returns {Promise<import('../entities/Product').Slide[]>}
   */
  async getSlides() { throw new Error('Not implemented'); }
}
