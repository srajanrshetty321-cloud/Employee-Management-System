import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  Edit2,
  Mail,
  MapPin,
  Phone,
  Trash2,
  User,
  Wallet,
} from 'lucide-react';
import { api } from '../services/api';
import type { Employee } from '../types';
import { formatCurrency, formatDate } from '../utils/format';
import { EmployeeAvatar } from '../components/EmployeeAvatar';
import { StatusIndicator } from '../components/StatusIndicator';

interface EmployeeDetailsPageProps {
  employeeId: number;
  refreshTrigger: number;
  onBack: () => void;
  onEditEmployee: (employee: Employee) => void;
  onDeleteEmployee: (employee: Employee) => void;
}

export const EmployeeDetailsPage: React.FC<EmployeeDetailsPageProps> = ({
  employeeId,
  refreshTrigger,
  onBack,
  onEditEmployee,
  onDeleteEmployee,
}) => {
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    api
      .getEmployee(employeeId)
      .then((res) => {
        if (active) setEmployee(res.employee);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Failed to load employee profile');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [employeeId, refreshTrigger]);

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="h-9 w-40 bg-slate-200 rounded-lg animate-pulse" />
        <div className="h-44 bg-white border border-slate-200 rounded-xl animate-pulse" />
        <div className="h-64 bg-white border border-slate-200 rounded-xl animate-pulse" />
      </div>
    );
  }

  if (error || !employee) {
    return (
      <div className="space-y-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Employees</span>
        </button>
        <div className="bg-white border border-rose-200 rounded-xl p-6 text-sm text-rose-700">
          {error || 'Employee record not found.'}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Employees</span>
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onEditEmployee(employee)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Edit2 className="w-4 h-4" />
            <span>Edit Employee</span>
          </button>
          <button
            type="button"
            onClick={() => onDeleteEmployee(employee)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Trash2 className="w-4 h-4" />
            <span>Delete</span>
          </button>
        </div>
      </div>

      {/* Profile Summary Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <EmployeeAvatar name={employee.full_name} size="lg" />
            <div>
              <div className="flex flex-wrap items-center gap-2.5 text-xs text-slate-500">
                <span className="font-mono font-medium text-indigo-700">{employee.employee_code}</span>
                <span aria-hidden="true">·</span>
                <span>{employee.department_name}</span>
                <span aria-hidden="true">·</span>
                <StatusIndicator status={employee.status} />
              </div>
              <h1 className="text-2xl font-display font-bold text-slate-900 mt-1">
                {employee.full_name}
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">{employee.designation}</p>
            </div>
          </div>

          <div className="sm:text-right border-t sm:border-t-0 pt-4 sm:pt-0 border-slate-200">
            <div className="text-xs text-slate-500">Annual Compensation</div>
            <div className="text-2xl font-display font-bold text-slate-900 tabular-nums mt-0.5">
              {formatCurrency(employee.salary)}
            </div>
            <div className="text-xs text-slate-500 mt-0.5 tabular-nums">
              {employee.experience} {employee.experience === 1 ? 'year' : 'years'} experience
            </div>
          </div>
        </div>
      </div>

      {/* Details Sections */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Personal & Contact Details */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-900">
              Personal & Contact Information
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Identity and communication channels</p>
          </div>

          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-3 flex items-start justify-between gap-4">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Mail className="w-4 h-4 text-slate-400" />
                <span>Email</span>
              </span>
              <span className="font-medium text-slate-900 text-right break-all">{employee.email}</span>
            </div>
            <div className="py-3 flex items-start justify-between gap-4">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Phone className="w-4 h-4 text-slate-400" />
                <span>Phone</span>
              </span>
              <span className="font-medium text-slate-900 tabular-nums text-right">{employee.phone}</span>
            </div>
            <div className="py-3 flex items-start justify-between gap-4">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <User className="w-4 h-4 text-slate-400" />
                <span>Gender</span>
              </span>
              <span className="font-medium text-slate-900 text-right">{employee.gender}</span>
            </div>
            <div className="py-3 flex items-start justify-between gap-4">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>Date of Birth</span>
              </span>
              <span className="font-medium text-slate-900 tabular-nums text-right">
                {formatDate(employee.date_of_birth)}
              </span>
            </div>
            <div className="py-3 flex items-start justify-between gap-4">
              <span className="inline-flex items-center gap-2 text-slate-500 shrink-0">
                <MapPin className="w-4 h-4 text-slate-400" />
                <span>Address</span>
              </span>
              <span className="font-medium text-slate-900 text-right">{employee.address}</span>
            </div>
          </div>
        </div>

        {/* Employment Details */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-900">
              Employment & Role Details
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Department placement and tenure</p>
          </div>

          <div className="divide-y divide-slate-100 text-sm">
            <div className="py-3 flex items-start justify-between gap-4">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Building2 className="w-4 h-4 text-slate-400" />
                <span>Department</span>
              </span>
              <span className="font-medium text-slate-900 text-right">
                {employee.department_name}
                {employee.department_code ? ` (${employee.department_code})` : ''}
              </span>
            </div>
            <div className="py-3 flex items-start justify-between gap-4">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Briefcase className="w-4 h-4 text-slate-400" />
                <span>Designation</span>
              </span>
              <span className="font-medium text-slate-900 text-right">{employee.designation}</span>
            </div>
            <div className="py-3 flex items-start justify-between gap-4">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span>Joining Date</span>
              </span>
              <span className="font-medium text-slate-900 tabular-nums text-right">
                {formatDate(employee.joining_date)}
              </span>
            </div>
            <div className="py-3 flex items-start justify-between gap-4">
              <span className="inline-flex items-center gap-2 text-slate-500">
                <Wallet className="w-4 h-4 text-slate-400" />
                <span>Annual Salary</span>
              </span>
              <span className="font-mono font-medium text-slate-900 tabular-nums text-right">
                {formatCurrency(employee.salary)}
              </span>
            </div>
            <div className="py-3 flex items-start justify-between gap-4">
              <span className="text-slate-500">Experience</span>
              <span className="font-medium text-slate-900 tabular-nums text-right">
                {employee.experience} {employee.experience === 1 ? 'Year' : 'Years'}
              </span>
            </div>
            <div className="py-3 flex items-start justify-between gap-4">
              <span className="text-slate-500">Employment Status</span>
              <StatusIndicator status={employee.status} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
