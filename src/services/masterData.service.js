import { apiClient } from '@/lib/axios';
import { extractItemResponse, extractListResponse } from '@/lib/utils';

function createCrudService(resource) {
  return {
    async list(params = {}) {
      const res = await apiClient.get(`/${resource}`, { params });
      return extractListResponse(res);
    },
    async getById(id) {
      const res = await apiClient.get(`/${resource}/${id}`);
      return extractItemResponse(res);
    },
    async create(payload) {
      const res = await apiClient.post(`/${resource}`, payload);
      return extractItemResponse(res);
    },
    async update(id, payload) {
      const res = await apiClient.put(`/${resource}/${id}`, payload);
      return extractItemResponse(res);
    },
    async remove(id) {
      const res = await apiClient.delete(`/${resource}/${id}`);
      return extractItemResponse(res);
    },
  };
}

export const productsService = createCrudService('products');
export const categoriesService = createCrudService('categories');
export const unitsService = createCrudService('units');
export const customersService = createCrudService('customers');
export const suppliersService = createCrudService('suppliers');
export const warehousesService = createCrudService('warehouses');
