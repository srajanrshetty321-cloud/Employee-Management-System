import { useCallback, useEffect, useState } from 'react';
import { api } from './services/api';
import type { Department, Employee, EmployeeFormInput, NavSection } from './types';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { EmployeeFormModal } from './components/EmployeeFormModal';
import { ConfirmModal } from './components/ConfirmModal';
import { ToastContainer, type ToastItem } from './components/ToastContainer';
import { DashboardPage } from './pages/DashboardPage';
import { EmployeesPage } from './pages/EmployeesPage';
import { EmployeeDetailsPage } from './pages/EmployeeDetailsPage';
import { DepartmentsPage } from './pages/DepartmentsPage';
import { ReportsPage } from './pages/ReportsPage';
import { ActivityLogPage } from './pages/ActivityLogPage';
import { SettingsPage } from './pages/SettingsPage';

export default function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [nextEmployeeCode, setNextEmployeeCode] = useState('EMP-1025');
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Employee details selection
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<number | null>(null);
  const [selectedEmployeeName, setSelectedEmployeeName] = useState<string>('');

  // Employee Add/Edit modal
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [empModalMode, setEmpModalMode] = useState<'create' | 'edit'>('create');
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  // Delete confirmation modal
  const [deletingEmployee, setDeletingEmployee] = useState<Employee | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Toast notifications
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = useCallback((type: 'success' | 'error', message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadSharedMetadata = useCallback(async () => {
    setDepartmentsLoading(true);
    try {
      const [deptRes, empRes] = await Promise.all([
        api.getDepartments(),
        api.getEmployees({ limit: 1 }),
      ]);
      setDepartments(deptRes.departments);
      setNextEmployeeCode(empRes.nextEmployeeCode || 'EMP-1025');
    } catch {
      // Errors surfaced in active views
    } finally {
      setDepartmentsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSharedMetadata();
  }, [loadSharedMetadata, refreshTrigger]);

  const triggerRefresh = useCallback(() => {
    setRefreshTrigger((n) => n + 1);
  }, []);

  const handleNavigate = (section: NavSection) => {
    setActiveSection(section);
  };

  const handleOpenAddEmployee = () => {
    setEmpModalMode('create');
    setEditingEmployee(null);
    setEmpModalOpen(true);
  };

  const handleOpenEditEmployee = (employee: Employee) => {
    setEmpModalMode('edit');
    setEditingEmployee(employee);
    setEmpModalOpen(true);
  };

  const handleViewEmployee = (id: number) => {
    setSelectedEmployeeId(id);
    setSelectedEmployeeName('');
    setActiveSection('employee-details');
    api
      .getEmployee(id)
      .then((res) => setSelectedEmployeeName(res.employee.full_name))
      .catch(() => {});
  };

  const handleSaveEmployee = async (data: EmployeeFormInput) => {
    if (empModalMode === 'create') {
      const res = await api.createEmployee(data);
      addToast('success', `Added ${res.employee.full_name} (${res.employee.employee_code}).`);
    } else if (editingEmployee) {
      const res = await api.updateEmployee(editingEmployee.id, data);
      addToast('success', `Updated ${res.employee.full_name}.`);
      if (selectedEmployeeId === editingEmployee.id) {
        setSelectedEmployeeName(res.employee.full_name);
      }
    }
    triggerRefresh();
  };

  const handleConfirmDeleteEmployee = async () => {
    if (!deletingEmployee) return;
    setDeleting(true);
    try {
      await api.deleteEmployee(deletingEmployee.id);
      addToast('success', `Deleted ${deletingEmployee.full_name} (${deletingEmployee.employee_code}).`);
      if (activeSection === 'employee-details' && selectedEmployeeId === deletingEmployee.id) {
        setActiveSection('employees');
        setSelectedEmployeeId(null);
      }
      setDeletingEmployee(null);
      triggerRefresh();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to delete employee');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onNavigate={handleNavigate}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader
          activeSection={activeSection}
          selectedEmployeeName={selectedEmployeeName}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onAddEmployee={handleOpenAddEmployee}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeSection === 'dashboard' && (
            <DashboardPage
              refreshTrigger={refreshTrigger}
              onNavigate={handleNavigate}
              onViewEmployee={handleViewEmployee}
              onAddEmployee={handleOpenAddEmployee}
              onToast={addToast}
            />
          )}

          {activeSection === 'employees' && (
            <EmployeesPage
              departments={departments}
              refreshTrigger={refreshTrigger}
              onRefresh={triggerRefresh}
              onAddEmployee={handleOpenAddEmployee}
              onEditEmployee={handleOpenEditEmployee}
              onViewEmployee={handleViewEmployee}
              onDeleteEmployee={(emp) => setDeletingEmployee(emp)}
              onToast={addToast}
            />
          )}

          {activeSection === 'employee-details' && selectedEmployeeId !== null && (
            <EmployeeDetailsPage
              employeeId={selectedEmployeeId}
              refreshTrigger={refreshTrigger}
              onBack={() => setActiveSection('employees')}
              onEditEmployee={handleOpenEditEmployee}
              onDeleteEmployee={(emp) => setDeletingEmployee(emp)}
            />
          )}

          {activeSection === 'departments' && (
            <DepartmentsPage
              departments={departments}
              loading={departmentsLoading}
              onRefresh={triggerRefresh}
              onViewEmployee={handleViewEmployee}
              onToast={addToast}
            />
          )}

          {activeSection === 'reports' && (
            <ReportsPage
              departments={departments}
              refreshTrigger={refreshTrigger}
              onViewEmployee={handleViewEmployee}
              onToast={addToast}
            />
          )}

          {activeSection === 'activity' && (
            <ActivityLogPage refreshTrigger={refreshTrigger} />
          )}

          {activeSection === 'settings' && (
            <SettingsPage
              refreshTrigger={refreshTrigger}
              onResetComplete={triggerRefresh}
              onToast={addToast}
            />
          )}
        </main>
      </div>

      <EmployeeFormModal
        open={empModalOpen}
        mode={empModalMode}
        initialEmployee={editingEmployee}
        nextEmployeeCode={nextEmployeeCode}
        departments={departments}
        onSubmit={handleSaveEmployee}
        onClose={() => setEmpModalOpen(false)}
      />

      <ConfirmModal
        open={Boolean(deletingEmployee)}
        title="Delete Employee Record"
        message={`Are you sure you want to permanently remove ${deletingEmployee?.full_name} (${deletingEmployee?.employee_code}) from the workforce database?`}
        confirmLabel="Delete Employee"
        loading={deleting}
        onConfirm={handleConfirmDeleteEmployee}
        onCancel={() => setDeletingEmployee(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
