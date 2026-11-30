export type EmployeeStatus = 'Active' | 'On Leave' | 'Probation' | 'Inactive';
export type Gender = 'Male' | 'Female' | 'Other' | 'Non-Binary' | 'Prefer not to say';

export interface EmployeeDTO {
  empNo: number;
  employeeCode: string;
  empName: string;
  doj: string;
  gender: string;
  bsalary: number;
  email: string;
  phone: string;
  departmentId: number;
  departmentName: string;
  designation: string;
  experience: number;
  status: string;
}

export type NavSection =
  | 'dashboard'
  | 'employees'
  | 'employee-details'
  | 'departments'
  | 'reports'
  | 'activity'
  | 'settings';

export interface Department {
  id: number;
  name: string;
  code: string;
  manager_name: string;
  description: string;
  budget: number;
  employee_count: number;
  active_count: number;
  average_salary: number;
  total_payroll: number;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: number;
  employee_code: string;
  full_name: string;
  email: string;
  phone: string;
  gender: Gender;
  date_of_birth: string;
  department_id: number;
  department_name: string;
  department_code?: string;
  department_manager?: string;
  designation: string;
  joining_date: string;
  salary: number;
  experience: number;
  status: EmployeeStatus;
  address: string;
  created_at: string;
  updated_at: string;
}

export interface ActivityLog {
  id: number;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'SYSTEM';
  entity_type: 'Employee' | 'Department' | 'System';
  entity_id: string;
  entity_name: string;
  details: string;
  created_at: string;
}

export interface DashboardData {
  stats: {
    totalEmployees: number;
    activeEmployees: number;
    departments: number;
    averageSalary: number;
    newEmployeesThisMonth: number;
    onLeaveEmployees: number;
    probationEmployees: number;
    inactiveEmployees: number;
  };
  departmentDistribution: Array<{
    id: number;
    name: string;
    code: string;
    count: number;
    avgSalary: number;
  }>;
  salaryDistribution: Array<{
    bracket: string;
    count: number;
  }>;
  monthlyHiring: Array<{
    month: string;
    label: string;
    count: number;
  }>;
  recentEmployees: Array<{
    id: number;
    employee_code: string;
    full_name: string;
    email: string;
    designation: string;
    joining_date: string;
    salary: number;
    status: EmployeeStatus;
    department_name: string;
  }>;
  recentActivity: ActivityLog[];
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface EmployeeListResponse {
  employees: Employee[];
  pagination: PaginationMeta;
  nextEmployeeCode: string;
}

export interface EmployeeFormInput {
  employee_code?: string;
  full_name: string;
  email: string;
  phone: string;
  gender: Gender;
  date_of_birth: string;
  department_id: number;
  designation: string;
  joining_date: string;
  salary: number;
  experience: number;
  status: EmployeeStatus;
  address: string;
}

export interface DepartmentFormInput {
  name: string;
  code: string;
  manager_name: string;
  description: string;
  budget: number;
}

export interface SettingsInfo {
  application: {
    name: string;
    version: string;
    environment: string;
    nodeVersion: string;
  };
  database: {
    engine: string;
    sqliteVersion: string;
    path: string;
    journalMode: string;
    sizeBytes: number;
  };
  counts: {
    employees: number;
    departments: number;
    activityLogs: number;
  };
}
