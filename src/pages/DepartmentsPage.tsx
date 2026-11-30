import React, { useState } from 'react';
import { Building2, Edit2, Eye, Plus, Trash2, Users } from 'lucide-react';
import { api } from '../services/api';
import type { Department, DepartmentFormInput, Employee } from '../types';
import { formatCurrency } from '../utils/format';
import { DepartmentFormModal } from '../components/DepartmentFormModal';
import { DepartmentDetailsModal } from '../components/DepartmentDetailsModal';
import { ConfirmModal } from '../components/ConfirmModal';

interface DepartmentsPageProps {
  departments: Department[];
  loading: boolean;
  onRefresh: () => void;
  onViewEmployee: (id: number) => void;
  onToast: (type: 'success' | 'error', message: string) => void;
}

export const DepartmentsPage: React.FC<DepartmentsPageProps> = ({
  departments,
  loading,
  onRefresh,
  onViewEmployee,
  onToast,
}) => {
  const [formOpen, setFormOpen] = useState(false);
  const [formMode, setFormMode] = useState<'create' | 'edit'>('create');
  const [editingDept, setEditingDept] = useState<Department | null>(null);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [selectedDept, setSelectedDept] = useState<Department | null>(null);
  const [deptEmployees, setDeptEmployees] = useState<Employee[]>([]);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [deletingDept, setDeletingDept] = useState<Department | null>(null);
  const [deleting, setDeleting] = useState(false);

  const totalHeadcount = departments.reduce((sum, d) => sum + (d.employee_count || 0), 0);
  const totalPayroll = departments.reduce((sum, d) => sum + (d.total_payroll || 0), 0);

  const handleOpenCreate = () => {
    setFormMode('create');
    setEditingDept(null);
    setFormOpen(true);
  };

  const handleOpenEdit = (dept: Department) => {
    setFormMode('edit');
    setEditingDept(dept);
    setFormOpen(true);
  };

  const handleViewDetails = async (dept: Department) => {
    setSelectedDept(dept);
    setDetailsOpen(true);
    setDetailsLoading(true);
    try {
      const res = await api.getDepartmentDetails(dept.id);
      setSelectedDept(res.department);
      setDeptEmployees(res.employees);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load department details');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleSubmitForm = async (data: DepartmentFormInput) => {
    if (formMode === 'create') {
      await api.createDepartment(data);
      onToast('success', `Department "${data.name}" created.`);
    } else if (editingDept) {
      await api.updateDepartment(editingDept.id, data);
      onToast('success', `Department "${data.name}" updated.`);
    }
    onRefresh();
  };

  const handleConfirmDelete = async () => {
    if (!deletingDept) return;
    setDeleting(true);
    try {
      await api.deleteDepartment(deletingDept.id);
      onToast('success', `Department "${deletingDept.name}" deleted.`);
      setDeletingDept(null);
      onRefresh();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to delete department');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight">
            Departments
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Organize business units, monitor payroll budgets, and manage department leadership.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCreate}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Add Department</span>
        </button>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Total Departments</div>
          <div className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
            {departments.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Assigned Staff</div>
          <div className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
            {totalHeadcount}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">Combined Annual Payroll</div>
          <div className="mt-2 text-2xl font-display font-bold text-slate-900 tabular-nums">
            {formatCurrency(totalPayroll)}
          </div>
        </div>
      </div>

      {/* Departments Grid */}
      {loading && departments.length === 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-52 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
      ) : departments.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center">
          <Building2 className="w-8 h-8 text-slate-400 mx-auto" />
          <p className="text-sm font-medium text-slate-900 mt-3">No departments configured</p>
          <p className="text-xs text-slate-500 mt-1">Create your first department to organize employees.</p>
          <button
            type="button"
            onClick={handleOpenCreate}
            className="mt-4 px-4 py-2 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
          >
            Add Department
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {departments.map((dept) => (
            <div
              key={dept.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono font-medium text-indigo-700">{dept.code}</div>
                    <h2 className="text-lg font-display font-semibold text-slate-900 mt-0.5">
                      {dept.name}
                    </h2>
                  </div>
                  <div className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-900 tabular-nums">
                    <Users className="w-4 h-4 text-slate-400" />
                    <span>{dept.employee_count}</span>
                  </div>
                </div>

                <p className="text-xs text-slate-500 mt-2 line-clamp-2 min-h-[2rem]">
                  {dept.description || 'No description provided.'}
                </p>

                <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-slate-500 block">Department Head</span>
                    <span className="font-medium text-slate-900 mt-0.5 block truncate">
                      {dept.manager_name || 'Unassigned'}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Avg Salary</span>
                    <span className="font-mono font-medium text-slate-900 mt-0.5 block tabular-nums">
                      {formatCurrency(dept.average_salary)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Annual Payroll</span>
                    <span className="font-mono font-medium text-slate-900 mt-0.5 block tabular-nums">
                      {formatCurrency(dept.total_payroll)}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Budget</span>
                    <span className="font-mono font-medium text-slate-900 mt-0.5 block tabular-nums">
                      {formatCurrency(dept.budget)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => handleViewDetails(dept)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-700"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View Details</span>
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => handleOpenEdit(dept)}
                    title="Edit Department"
                    className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                    aria-label={`Edit ${dept.name}`}
                  >
                    <Edit2 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeletingDept(dept)}
                    title="Delete Department"
                    className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                    aria-label={`Delete ${dept.name}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      <DepartmentFormModal
        open={formOpen}
        mode={formMode}
        initialDepartment={editingDept}
        onSubmit={handleSubmitForm}
        onClose={() => setFormOpen(false)}
      />

      <DepartmentDetailsModal
        open={detailsOpen}
        department={selectedDept}
        employees={deptEmployees}
        loading={detailsLoading}
        onClose={() => setDetailsOpen(false)}
        onViewEmployee={onViewEmployee}
      />

      <ConfirmModal
        open={Boolean(deletingDept)}
        title="Delete Department"
        message={
          deletingDept && deletingDept.employee_count > 0
            ? `${deletingDept.name} currently has ${deletingDept.employee_count} assigned employee(s). Reassign or remove those employees before deleting this department.`
            : `Are you sure you want to delete "${deletingDept?.name}"? This action cannot be undone.`
        }
        confirmLabel="Delete Department"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingDept(null)}
      />
    </div>
  );
};
