import { apiClient } from '@/lib/axios';
import { extractItemResponse, extractListResponse } from '@/lib/utils';

export const hrService = {
  async listEmployees(params = {}) {
    const res = await apiClient.get('/hr/employees', { params });
    return extractListResponse(res);
  },
  async createEmployee(payload) {
    const res = await apiClient.post('/hr/employees', payload);
    return extractItemResponse(res);
  },
  async updateEmployee(id, payload) {
    const res = await apiClient.put(`/hr/employees/${id}`, payload);
    return extractItemResponse(res);
  },
  async deleteEmployee(id) {
    const res = await apiClient.delete(`/hr/employees/${id}`);
    return extractItemResponse(res);
  },
  async listDepartments(params = {}) {
    const res = await apiClient.get('/hr/departments', { params });
    return extractListResponse(res);
  },
  async createDepartment(payload) {
    const res = await apiClient.post('/hr/departments', payload);
    return extractItemResponse(res);
  },
  async updateDepartment(id, payload) {
    const res = await apiClient.put(`/hr/departments/${id}`, payload);
    return extractItemResponse(res);
  },
  async deleteDepartment(id) {
    const res = await apiClient.delete(`/hr/departments/${id}`);
    return extractItemResponse(res);
  },
  async listAttendance(params = {}) {
    const res = await apiClient.get('/hr/attendance', { params });
    return extractListResponse(res);
  },
  async recordAttendance(payload) {
    const res = await apiClient.post('/hr/attendance', payload);
    return extractItemResponse(res);
  },
  async listLeaves(params = {}) {
    const res = await apiClient.get('/hr/leaves', { params });
    return extractListResponse(res);
  },
  async createLeave(payload) {
    const res = await apiClient.post('/hr/leaves', payload);
    return extractItemResponse(res);
  },
  async decideLeave(id, payload) {
    const res = await apiClient.patch(`/hr/leaves/${id}/decision`, payload);
    return extractItemResponse(res);
  },
  async listPayroll(params = {}) {
    const res = await apiClient.get('/hr/payroll', { params });
    return extractListResponse(res);
  },
  async generatePayroll(payload) {
    const res = await apiClient.post('/hr/payroll', payload);
    return extractItemResponse(res);
  },
  async markPayrollPaid(id) {
    const res = await apiClient.patch(`/hr/payroll/${id}/pay`);
    return extractItemResponse(res);
  },
};
