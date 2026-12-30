import { apiClient } from '@/lib/axios';
import { extractItemResponse } from '@/lib/utils';

export const authService = {
  async login(payload) {
    const res = await apiClient.post('/auth/login', payload);
    return extractItemResponse(res);
  },

  async logout(refreshToken) {
    const res = await apiClient.post(
      '/auth/logout',
      refreshToken ? { refreshToken } : {}
    );
    return extractItemResponse(res);
  },

  async getMe() {
    const res = await apiClient.get('/auth/me');
    return extractItemResponse(res);
  },

  async changePassword(payload) {
    const res = await apiClient.put('/auth/password', payload);
    return extractItemResponse(res);
  },
};
