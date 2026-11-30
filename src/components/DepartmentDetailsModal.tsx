import React from 'react';
import { X, Users, DollarSign, UserCheck } from 'lucide-react';
import type { Department, Employee } from '../types';
import { formatCurrency } from '../utils/format';
import { EmployeeAvatar } from './EmployeeAvatar';
import { StatusIndicator } from './StatusIndicator';

interface DepartmentDetailsModalProps {
  open: boolean;
  department: Department | null;
  employees: Employee[];
  loading: boolean;
  onClose: () => void;
  onViewEmployee: (id: number) => void;
}

export const DepartmentDetailsModal: React.FC<DepartmentDetailsModalProps> = ({
  open,
  department,
  employees,
  loading,
  onClose,
  onViewEmployee,
}) => {
  if (!open || !department) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
      <div
        className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-3xl max-h-[85vh] flex flex-col overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dept-detail-title"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-medium text-indigo-700">{department.code}</span>
              <span aria-hidden="true">·</span>
              <span>Department Overview</span>
            </div>
            <h2 id="dept-detail-title" className="text-lg font-display font-semibold text-slate-900 mt-0.5">
              {department.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Users className="w-3.5 h-3.5" />
                <span>Headcount</span>
              </div>
              <div className="mt-1 text-xl font-display font-semibold text-slate-900 tabular-nums">
                {department.employee_count}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <UserCheck className="w-3.5 h-3.5" />
                <span>Active Staff</span>
              </div>
              <div className="mt-1 text-xl font-display font-semibold text-slate-900 tabular-nums">
                {department.active_count || 0}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <DollarSign className="w-3.5 h-3.5" />
                <span>Avg Salary</span>
              </div>
              <div className="mt-1 text-xl font-display font-semibold text-slate-900 tabular-nums">
                {formatCurrency(department.average_salary)}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Annual Budget</div>
              <div className="mt-1 text-xl font-display font-semibold text-slate-900 tabular-nums">
                {formatCurrency(department.budget)}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm border-y border-slate-200 py-4">
            <div>
              <div className="text-xs text-slate-500">Department Head</div>
              <div className="font-medium text-slate-900 mt-0.5">
                {department.manager_name || 'Unassigned'}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Total Annual Payroll</div>
              <div className="font-medium text-slate-900 mt-0.5 tabular-nums">
                {formatCurrency(department.total_payroll)}
              </div>
            </div>
            {department.description && (
              <div className="sm:col-span-2">
                <div className="text-xs text-slate-500">Scope & Description</div>
                <p className="text-slate-700 mt-0.5 leading-relaxed">{department.description}</p>
              </div>
            )}
          </div>

          <div>
            <h3 className="text-sm font-display font-semibold text-slate-900 mb-3">
              Assigned Employees ({employees.length})
            </h3>
            {loading ? (
              <div className="py-8 text-center text-sm text-slate-500">Loading roster...</div>
            ) : employees.length === 0 ? (
              <div className="py-8 text-center text-sm text-slate-500 bg-slate-50 rounded-lg border border-slate-200">
                No employees are currently assigned to this department.
              </div>
            ) : (
              <div className="border border-slate-200 rounded-lg overflow-hidden">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                      <th className="py-2.5 px-4">Employee</th>
                      <th className="py-2.5 px-4">Designation</th>
                      <th className="py-2.5 px-4 text-right">Salary</th>
                      <th className="py-2.5 px-4">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-sm">
                    {employees.map((emp) => (
                      <tr
                        key={emp.id}
                        onClick={() => {
                          onClose();
                          onViewEmployee(emp.id);
                        }}
                        className="hover:bg-slate-50 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 px-4">
                          <div className="flex items-center gap-2.5">
                            <EmployeeAvatar name={emp.full_name} size="sm" />
                            <div>
                              <div className="font-medium text-slate-900">{emp.full_name}</div>
                              <div className="text-xs font-mono text-slate-500">{emp.employee_code}</div>
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-slate-700">{emp.designation}</td>
                        <td className="py-2.5 px-4 text-right font-mono text-slate-900 tabular-nums">
                          {formatCurrency(emp.salary)}
                        </td>
                        <td className="py-2.5 px-4">
                          <StatusIndicator status={emp.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
