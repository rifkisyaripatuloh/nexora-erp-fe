import { apiClient } from '@/lib/axios';
import { extractItemResponse } from '@/lib/utils';

export const dashboardService = {
  async getSummary(params = { period: 'monthly' }) {
    const res = await apiClient.get('/dashboard/summary', { params });
    return extractItemResponse(res);
  },
};
