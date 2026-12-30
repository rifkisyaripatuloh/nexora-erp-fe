import { apiClient } from '@/lib/axios';
import { extractItemResponse, extractListResponse } from '@/lib/utils';

export const reportsService = {
  async getSalesReport(params = {}) {
    const res = await apiClient.get('/reports/sales', { params });
    return extractItemResponse(res);
  },
  async getInventoryValuation(params = {}) {
    const res = await apiClient.get('/reports/inventory-valuation', { params });
    return extractItemResponse(res);
  },
  async getProfitLoss(params = {}) {
    const res = await apiClient.get('/reports/profit-loss', { params });
    return extractItemResponse(res);
  },
  async getBalanceSheet(params = {}) {
    const res = await apiClient.get('/reports/balance-sheet', { params });
    return extractItemResponse(res);
  },
  async getTrialBalance(params = {}) {
    const res = await apiClient.get('/reports/trial-balance', { params });
    return extractItemResponse(res);
  },
  async getHrPayroll(params = {}) {
    const res = await apiClient.get('/reports/hr-payroll', { params });
    return extractItemResponse(res);
  },
};

export const settingsService = {
  async getCompany() {
    const res = await apiClient.get('/settings/company');
    return extractItemResponse(res);
  },
  async updateCompany(payload) {
    const res = await apiClient.put('/settings/company', payload);
    return extractItemResponse(res);
  },
  async listUsers(params = {}) {
    const res = await apiClient.get('/settings/users', { params });
    return extractListResponse(res);
  },
  async createUser(payload) {
    const res = await apiClient.post('/settings/users', payload);
    return extractItemResponse(res);
  },
  async updateUser(id, payload) {
    const res = await apiClient.put(`/settings/users/${id}`, payload);
    return extractItemResponse(res);
  },
  async deleteUser(id) {
    const res = await apiClient.delete(`/settings/users/${id}`);
    return extractItemResponse(res);
  },
};
