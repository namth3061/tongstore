/**
 * OrderRepository
 * Implements IOrderRepository using the Next.js API client.
 */
import apiClient from '../api/apiClient';
import { IOrderRepository } from '../../domain/interfaces/IOrderRepository';

export class OrderRepository extends IOrderRepository {
  async createOrder({ items, customerName, customerPhone, customerAddress }) {
    return apiClient.createOrder({
      items: items.map((item) => ({
        product_id: item.product.id,
        quantity: item.quantity,
        size: item.size ?? null,
      })),
      customer_name:    customerName    ?? null,
      customer_phone:   customerPhone   ?? null,
      customer_address: customerAddress ?? null,
    });
  }
}

export const orderRepository = new OrderRepository();
