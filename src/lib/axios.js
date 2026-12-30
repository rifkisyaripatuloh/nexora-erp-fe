import axios from 'axios';
import { ENV } from '@/config/env';

let authStoreRef = null;
let uiStoreRef = null;

export function bindAxiosStores({ authStore, uiStore }) {
  authStoreRef = authStore;
  uiStoreRef = uiStore;
}

export const apiClient = axios.create({
  baseURL: ENV.API_BASE_URL,
  timeout: 20000,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

let isRefreshing = false;
let failedQueue = [];

function processQueue(error, token = null) {
  failedQueue.forEach((promise) => {
    if (error) {
      promise.reject(error);
    } else {
      promise.resolve(token);
    }
  });
  failedQueue = [];
}

apiClient.interceptors.request.use(
  (config) => {
    const token = authStoreRef?.getState()?.accessToken;
    const language = uiStoreRef?.getState()?.language || ENV.DEFAULT_LOCALE;
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    config.headers['Accept-Language'] = language;
    return config;
  },
  (error) => Promise.reject(error)
);

apiClient.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status = error?.response?.status;
    const url = originalRequest?.url || '';

    const isAuthEndpoint =
      url.includes('/auth/login') || url.includes('/auth/refresh');

    if (status === 401 && !originalRequest?._retry && !isAuthEndpoint) {
      const refreshToken = authStoreRef?.getState()?.refreshToken;
      if (!refreshToken) {
        authStoreRef?.getState()?.clearAuth();
        return Promise.reject(error);
      }

      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        }).then((newToken) => {
          originalRequest.headers.Authorization = `Bearer ${newToken}`;
          return apiClient(originalRequest);
        });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      try {
        const refreshRes = await axios.post(`${ENV.API_BASE_URL}/auth/refresh`, {
          refreshToken,
        });
        const data = refreshRes?.data?.data ?? refreshRes?.data;
        const nextAccessToken = data?.accessToken;
        const nextRefreshToken = data?.refreshToken ?? refreshToken;

        if (!nextAccessToken) {
          throw new Error('Refresh token response missing accessToken');
        }

        authStoreRef?.getState()?.setTokens({
          accessToken: nextAccessToken,
          refreshToken: nextRefreshToken,
        });
        if (data?.user) {
          authStoreRef?.getState()?.setUser(data.user);
        }
        processQueue(null, nextAccessToken);
        originalRequest.headers.Authorization = `Bearer ${nextAccessToken}`;
        return apiClient(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        authStoreRef?.getState()?.clearAuth();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);
