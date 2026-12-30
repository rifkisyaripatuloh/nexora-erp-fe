import { apiClient } from '@/lib/axios';
import { extractItemResponse, extractListResponse } from '@/lib/utils';

export const financeService = {
  async listAccounts(params = {}) {
    const res = await apiClient.get('/finance/accounts', { params });
    return extractListResponse(res);
  },
  async createAccount(payload) {
    const res = await apiClient.post('/finance/accounts', payload);
    return extractItemResponse(res);
  },
  async updateAccount(id, payload) {
    const res = await apiClient.put(`/finance/accounts/${id}`, payload);
    return extractItemResponse(res);
  },
  async deleteAccount(id) {
    const res = await apiClient.delete(`/finance/accounts/${id}`);
    return extractItemResponse(res);
  },
  async listJournals(params = {}) {
    const res = await apiClient.get('/finance/journals', { params });
    return extractListResponse(res);
  },
  async createJournal(payload) {
    const res = await apiClient.post('/finance/journals', payload);
    return extractItemResponse(res);
  },
  async postJournal(id) {
    const res = await apiClient.patch(`/finance/journals/${id}/post`);
    return extractItemResponse(res);
  },
  async getLedger(params = {}) {
    const res = await apiClient.get('/finance/ledger', { params });
    return extractItemResponse(res);
  },
  async getReceivablesPayables(params = {}) {
    const res = await apiClient.get('/finance/receivables-payables', { params });
    return extractItemResponse(res);
  },
};
