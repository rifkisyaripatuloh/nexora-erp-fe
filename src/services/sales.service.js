import { apiClient } from '@/lib/axios';
import { extractItemResponse, extractListResponse } from '@/lib/utils';

export const salesService = {
  async listOrders(params = {}) {
    const res = await apiClient.get('/sales/orders', { params });
    return extractListResponse(res);
  },
  async getOrder(id) {
    const res = await apiClient.get(`/sales/orders/${id}`);
    return extractItemResponse(res);
  },
  async createOrder(payload) {
    const res = await apiClient.post('/sales/orders', payload);
    return extractItemResponse(res);
  },
  async updateOrder(id, payload) {
    const res = await apiClient.put(`/sales/orders/${id}`, payload);
    return extractItemResponse(res);
  },
  async updateOrderStatus(id, status) {
    const res = await apiClient.patch(`/sales/orders/${id}/status`, { status });
    return extractItemResponse(res);
  },
  async listInvoices(params = {}) {
    const res = await apiClient.get('/sales/invoices', { params });
    return extractListResponse(res);
  },
  async getInvoice(id) {
    const res = await apiClient.get(`/sales/invoices/${id}`);
    return extractItemResponse(res);
  },
  async createInvoice(payload) {
    const res = await apiClient.post('/sales/invoices', payload);
    return extractItemResponse(res);
  },
  async recordInvoicePayment(id, payload) {
    const res = await apiClient.post(`/sales/invoices/${id}/payments`, payload);
    return extractItemResponse(res);
  },
};
