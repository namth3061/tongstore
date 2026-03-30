/**
 * Order Repository Interface
 * Defines the contract for order-related operations.
 */
export class IOrderRepository {
  /**
   * @param {import('../entities/Product').OrderRequest} order
   * @returns {Promise<import('../entities/Product').OrderResponse>}
   */
  async createOrder(order) { throw new Error('Not implemented'); }
}
