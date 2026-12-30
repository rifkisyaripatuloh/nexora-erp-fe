import { apiClient } from '@/lib/axios';
import { extractItemResponse, extractListResponse } from '@/lib/utils';

export const inventoryService = {
  async getStocks(params = {}) {
    const res = await apiClient.get('/inventory/stocks', { params });
    return extractListResponse(res);
  },
  async getMovements(params = {}) {
    const res = await apiClient.get('/inventory/movements', { params });
    return extractListResponse(res);
  },
  async adjustStock(payload) {
    const res = await apiClient.post('/inventory/adjustments', payload);
    return extractItemResponse(res);
  },
  async transferStock(payload) {
    const res = await apiClient.post('/inventory/transfers', payload);
    return extractItemResponse(res);
  },
};
