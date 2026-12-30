import { apiClient } from '@/lib/axios';
import { extractItemResponse, extractListResponse } from '@/lib/utils';

export const purchasingService = {
  async listOrders(params = {}) {
    const res = await apiClient.get('/purchasing/orders', { params });
    return extractListResponse(res);
  },
  async getOrder(id) {
    const res = await apiClient.get(`/purchasing/orders/${id}`);
    return extractItemResponse(res);
  },
  async createOrder(payload) {
    const res = await apiClient.post('/purchasing/orders', payload);
    return extractItemResponse(res);
  },
  async updateOrder(id, payload) {
    const res = await apiClient.put(`/purchasing/orders/${id}`, payload);
    return extractItemResponse(res);
  },
  async updateOrderStatus(id, status) {
    const res = await apiClient.patch(`/purchasing/orders/${id}/status`, { status });
    return extractItemResponse(res);
  },
  async listReceipts(params = {}) {
    const res = await apiClient.get('/purchasing/receipts', { params });
    return extractListResponse(res);
  },
  async createReceipt(payload) {
    const res = await apiClient.post('/purchasing/receipts', payload);
    return extractItemResponse(res);
  },
  async listBills(params = {}) {
    const res = await apiClient.get('/purchasing/bills', { params });
    return extractListResponse(res);
  },
  async createBill(payload) {
    const res = await apiClient.post('/purchasing/bills', payload);
    return extractItemResponse(res);
  },
  async payBill(id, payload) {
    const res = await apiClient.post(`/purchasing/bills/${id}/payments`, payload);
    return extractItemResponse(res);
  },
};
