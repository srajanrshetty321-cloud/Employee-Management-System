import type {
  ActivityLog,
  DashboardData,
  Department,
  DepartmentFormInput,
  Employee,
  EmployeeDTO,
  EmployeeFormInput,
  EmployeeListResponse,
  PaginationMeta,
  SettingsInfo,
} from '../types';

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: {
      'Content-Type': 'application/json',
      ...(options?.headers || {}),
    },
    ...options,
  });

  if (res.status === 204) {
    if (!res.ok) throw new Error(`Request failed (${res.status})`);
    return undefined as T;
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data as T;
}

export interface EmployeeQueryParams {
  search?: string;
  department?: string;
  status?: string;
  minSalary?: string;
  maxSalary?: string;
  minExp?: string;
  maxExp?: string;
  joinedFrom?: string;
  joinedTo?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
  export?: boolean;
}

function buildQuery(params: Record<string, string | number | boolean | undefined>): string {
  const qs = new URLSearchParams();
  for (const [key, val] of Object.entries(params)) {
    if (val !== undefined && val !== '' && val !== 'all') {
      qs.set(key, String(val));
    }
  }
  const str = qs.toString();
  return str ? `?${str}` : '';
}

export const api = {
  getDashboard: () => request<DashboardData>('/api/dashboard'),

  getEmployees: (params: EmployeeQueryParams = {}) =>
    request<EmployeeListResponse>(`/api/employees${buildQuery(params as Record<string, string | number | boolean | undefined>)}`),

  getEmployee: (id: number) => request<{ employee: Employee }>(`/api/employees/${id}`),

  getEmployeeByCode: (code: string) =>
    request<{ employee: Employee }>(`/api/employees/code/${encodeURIComponent(code)}`),

  createEmployee: (payload: EmployeeFormInput) =>
    request<{ employee: Employee }>('/api/employees', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEmployee: (id: number, payload: EmployeeFormInput) =>
    request<{ employee: Employee }>(`/api/employees/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteEmployee: (id: number) =>
    request<{ message: string; id: number }>(`/api/employees/${id}`, {
      method: 'DELETE',
    }),

  getDepartments: () => request<{ departments: Department[] }>('/api/departments'),

  getDepartmentDetails: (id: number) =>
    request<{ department: Department; employees: Employee[] }>(`/api/departments/${id}`),

  createDepartment: (payload: DepartmentFormInput) =>
    request<{ department: Department }>('/api/departments', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateDepartment: (id: number, payload: DepartmentFormInput) =>
    request<{ department: Department }>(`/api/departments/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  deleteDepartment: (id: number) =>
    request<{ message: string; id: number }>(`/api/departments/${id}`, {
      method: 'DELETE',
    }),

  getDepartmentReport: (departmentId?: number) =>
    request<{
      summary: Array<{
        id: number;
        name: string;
        code: string;
        manager_name: string;
        budget: number;
        total_employees: number;
        active_count: number;
        non_active_count: number;
        average_salary: number;
        min_salary: number;
        max_salary: number;
        total_payroll: number;
        average_experience: number;
      }>;
      employees: Employee[];
    }>(`/api/reports/department${departmentId ? `?departmentId=${departmentId}` : ''}`),

  getSalaryReport: (threshold: number, comparator: 'above' | 'below') =>
    request<{
      threshold: number;
      comparator: 'above' | 'below';
      stats: { total: number; average: number; minimum: number; maximum: number; totalPayroll: number };
      byDepartment: Array<{ department_name: string; avg_salary: number; total_salary: number; count: number }>;
      employees: Employee[];
    }>(`/api/reports/salary?threshold=${encodeURIComponent(threshold)}&comparator=${comparator}`),

  getExperienceReport: (bracket: string, minExperience?: string) =>
    request<{
      grouped: Array<{ bracket: string; count: number; avg_salary: number; avg_experience: number }>;
      employees: Employee[];
      bracket: string;
      minExperience: number | null;
    }>(`/api/reports/experience${buildQuery({ bracket: bracket === 'all' ? '' : bracket, minExperience })}`),

  getPrefixReport: (prefix: string) =>
    request<{
      prefix: string;
      employees: Employee[];
      letterCounts: Array<{ letter: string; count: number }>;
    }>(`/api/reports/prefix?prefix=${encodeURIComponent(prefix)}`),

  getJoiningReport: (from: string, to: string) =>
    request<{
      from: string;
      to: string;
      employees: Employee[];
      byYear: Array<{ year: string; count: number }>;
    }>(`/api/reports/joining${buildQuery({ from, to })}`),

  getStatusReport: (status: string) =>
    request<{
      breakdown: Array<{ status: string; count: number; avg_salary: number }>;
      employees: Employee[];
      statusFilter: string;
    }>(`/api/reports/status?status=${encodeURIComponent(status)}`),

  getActivityLogs: (params: { action?: string; entityType?: string; search?: string; page?: number; limit?: number }) =>
    request<{ logs: ActivityLog[]; pagination: PaginationMeta }>(
      `/api/activity${buildQuery(params as Record<string, string | number | boolean | undefined>)}`
    ),

  getSettings: () => request<SettingsInfo>('/api/settings'),

  resetSampleData: () =>
    request<{ message: string; counts: { employees: number; departments: number } }>('/api/settings/reset', {
      method: 'POST',
    }),

  // Specification-aligned /api/v1/employees endpoints
  getEmployeesV1: () => request<EmployeeDTO[]>('/api/v1/employees'),

  getEmployeeV1: (empNo: number | string) =>
    request<EmployeeDTO>(`/api/v1/employees/${encodeURIComponent(String(empNo))}`),

  createEmployeeV1: (payload: { empName: string; doj: string; gender: string; bsalary: number; departmentId?: number; status?: string }) =>
    request<EmployeeDTO>('/api/v1/employees', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  updateEmployeeV1: (empNo: number, payload: { empName: string; doj: string; gender: string; bsalary: number; status?: string }) =>
    request<EmployeeDTO>(`/api/v1/employees/${empNo}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),

  updateEmployeeStatusV1: (empNo: number, status: 'Active' | 'Inactive' | 'On Leave' | 'Probation') =>
    request<EmployeeDTO>(`/api/v1/employees/${empNo}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),

  deleteEmployeeV1: (empNo: number) =>
    request<void>(`/api/v1/employees/${empNo}`, {
      method: 'DELETE',
    }),

  batchDeleteEmployeesV1: (empNos: number[]) =>
    request<{ deletedCount: number; deletedIds: number[] }>('/api/v1/employees/batch-delete', {
      method: 'POST',
      body: JSON.stringify({ empNos }),
    }),

  getReportPrefixV1: (letter: string) =>
    request<EmployeeDTO[]>(`/api/v1/employees/reports/prefix${buildQuery({ letter })}`),

  getReportExperienceV1: (years: number) =>
    request<EmployeeDTO[]>(`/api/v1/employees/reports/experience${buildQuery({ years })}`),

  getReportSalaryV1: (minSalary: number) =>
    request<EmployeeDTO[]>(`/api/v1/employees/reports/salary${buildQuery({ minSalary })}`),
};
