import React, { useCallback, useEffect, useState } from 'react';
import { api } from './services/api';
import type { EmployeeDTO } from './types';
import { formatCurrency, formatDate } from './utils/format';
import { ConfirmModal } from './components/ConfirmModal';
import { ToastContainer, type ToastItem } from './components/ToastContainer';

type ActiveTab = 'dashboard' | 'add' | 'view' | 'edit' | 'search' | 'reports';
type ReportType = 'prefix' | 'experience' | 'salary';

export default function App() {
  const todayIso = new Date().toISOString().slice(0, 10);

  const [activeTab, setActiveTab] = useState<ActiveTab>('dashboard');
  const [employees, setEmployees] = useState<EmployeeDTO[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Employee form state
  const [addName, setAddName] = useState('');
  const [addDoj, setAddDoj] = useState('');
  const [addGender, setAddGender] = useState('');
  const [addSalary, setAddSalary] = useState('');
  const [addSaving, setAddSaving] = useState(false);
  const [addError, setAddError] = useState('');

  // Edit Employee form state
  const [editEmpNo, setEditEmpNo] = useState('');
  const [editName, setEditName] = useState('');
  const [editDoj, setEditDoj] = useState('');
  const [editGender, setEditGender] = useState('');
  const [editSalary, setEditSalary] = useState('');
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');

  // Delete confirmation modal
  const [deletingEmp, setDeletingEmp] = useState<EmployeeDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Search Employee state
  const [searchEmpNo, setSearchEmpNo] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchResult, setSearchResult] = useState<EmployeeDTO | null>(null);
  const [searchError, setSearchError] = useState('');

  // Reports state
  const [activeReport, setActiveReport] = useState<ReportType>('prefix');
  const [reportError, setReportError] = useState('');
  const [prefixInput, setPrefixInput] = useState('');
  const [prefixResults, setPrefixResults] = useState<EmployeeDTO[] | null>(null);
  const [prefixLoading, setPrefixLoading] = useState(false);

  const [expInput, setExpInput] = useState('');
  const [expResults, setExpResults] = useState<EmployeeDTO[] | null>(null);
  const [expLoading, setExpLoading] = useState(false);

  const [salaryInput, setSalaryInput] = useState('');
  const [salaryResults, setSalaryResults] = useState<EmployeeDTO[] | null>(null);
  const [salaryLoading, setSalaryLoading] = useState(false);

  // Toasts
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

  const loadEmployees = useCallback(async (showFeedback = false) => {
    setLoading(true);
    try {
      const list = await api.getEmployeesV1();
      setEmployees(list);
      if (showFeedback) {
        addToast('success', 'Employee records refreshed.');
      }
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to load employees');
    } finally {
      setLoading(false);
    }
  }, [addToast]);

  useEffect(() => {
    loadEmployees();
  }, [loadEmployees]);

  // Add Employee handlers
  const handleResetAdd = () => {
    setAddName('');
    setAddDoj('');
    setAddGender('');
    setAddSalary('');
    setAddError('');
  };

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddError('');
    const trimmedName = addName.trim();
    const parsedSalary = Number(addSalary);

    if (!trimmedName) {
      setAddError('Employee Name cannot be blank.');
      return;
    }
    if (trimmedName.length > 100) {
      setAddError('Employee Name cannot exceed 100 characters.');
      return;
    }
    if (!addDoj) {
      setAddError('Date of Joining is required.');
      return;
    }
    if (addDoj > todayIso) {
      setAddError('Date of Joining cannot be in the future.');
      return;
    }
    if (!addGender) {
      setAddError('Please select a Gender.');
      return;
    }
    if (!Number.isFinite(parsedSalary) || parsedSalary <= 0 || parsedSalary > 99999999.99) {
      setAddError('Basic Salary must be greater than 0 and up to 99,999,999.99.');
      return;
    }

    setAddSaving(true);
    try {
      const created = await api.createEmployeeV1({
        empName: trimmedName,
        doj: addDoj,
        gender: addGender,
        bsalary: Math.round(parsedSalary * 100) / 100,
      });
      addToast('success', `Employee ${created.empName} (#${created.empNo}) added.`);
      handleResetAdd();
      await loadEmployees();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to add employee';
      setAddError(msg);
      addToast('error', msg);
    } finally {
      setAddSaving(false);
    }
  };

  // Populate Edit form and navigate to Edit view
  const handleStartEdit = (emp: EmployeeDTO) => {
    setEditError('');
    setEditEmpNo(String(emp.empNo));
    setEditName(emp.empName);
    setEditDoj(emp.doj);
    setEditGender(emp.gender);
    setEditSalary(String(emp.bsalary));
    setActiveTab('edit');
  };

  const handleCancelEdit = () => {
    setEditEmpNo('');
    setEditName('');
    setEditDoj('');
    setEditGender('');
    setEditSalary('');
    setEditError('');
    setActiveTab('view');
  };

  const handleEditSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setEditError('');
    if (!editEmpNo.trim()) {
      setEditError('Select an employee from View Employees to edit.');
      return;
    }
    const trimmedName = editName.trim();
    const parsedSalary = Number(editSalary);

    if (!trimmedName) {
      setEditError('Employee Name cannot be blank.');
      return;
    }
    if (trimmedName.length > 100) {
      setEditError('Employee Name cannot exceed 100 characters.');
      return;
    }
    if (!editDoj) {
      setEditError('Date of Joining is required.');
      return;
    }
    if (editDoj > todayIso) {
      setEditError('Date of Joining cannot be in the future.');
      return;
    }
    if (!editGender) {
      setEditError('Please select a Gender.');
      return;
    }
    if (!Number.isFinite(parsedSalary) || parsedSalary <= 0 || parsedSalary > 99999999.99) {
      setEditError('Basic Salary must be greater than 0 and up to 99,999,999.99.');
      return;
    }

    setEditSaving(true);
    try {
      const updated = await api.updateEmployeeV1(Number(editEmpNo), {
        empName: trimmedName,
        doj: editDoj,
        gender: editGender,
        bsalary: Math.round(parsedSalary * 100) / 100,
      });
      addToast('success', `Updated Employee #${updated.empNo} (${updated.empName}).`);
      if (searchResult && searchResult.empNo === updated.empNo) {
        setSearchResult(updated);
      }
      handleCancelEdit();
      await loadEmployees();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to update employee';
      setEditError(msg);
      addToast('error', msg);
    } finally {
      setEditSaving(false);
    }
  };

  // Delete Employee
  const handleConfirmDelete = async () => {
    if (!deletingEmp) return;
    setDeleting(true);
    try {
      await api.deleteEmployeeV1(deletingEmp.empNo);
      addToast('success', `Deleted ${deletingEmp.empName} (#${deletingEmp.empNo}).`);
      if (editEmpNo === String(deletingEmp.empNo)) {
        setEditEmpNo('');
        setEditName('');
        setEditDoj('');
        setEditGender('');
        setEditSalary('');
      }
      if (searchResult && searchResult.empNo === deletingEmp.empNo) {
        setSearchResult(null);
      }
      setDeletingEmp(null);
      await loadEmployees();
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to delete employee');
    } finally {
      setDeleting(false);
    }
  };

  // Search Employee by Number
  const handleSearchEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchEmpNo.trim();
    if (!q) {
      setSearchError('Please enter an Employee Number.');
      setSearchResult(null);
      return;
    }
    setSearching(true);
    setSearchError('');
    setSearchResult(null);
    try {
      const emp = await api.getEmployeeV1(q);
      setSearchResult(emp);
    } catch (err) {
      setSearchError(err instanceof Error ? err.message : `Employee ${q} not found.`);
    } finally {
      setSearching(false);
    }
  };

  // Report Handlers
  const handlePrefixReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportError('');
    const letter = prefixInput.trim();
    if (!letter) {
      setReportError('Enter starting letters for the Name Prefix report.');
      return;
    }
    setPrefixLoading(true);
    try {
      const rows = await api.getReportPrefixV1(letter);
      setPrefixResults(rows);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate prefix report';
      setReportError(msg);
    } finally {
      setPrefixLoading(false);
    }
  };

  const handleExperienceReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportError('');
    const years = Number(expInput);
    if (expInput.trim() === '' || !Number.isFinite(years) || years < 0) {
      setReportError('Enter a valid non-negative number of years.');
      return;
    }
    setExpLoading(true);
    try {
      const rows = await api.getReportExperienceV1(years);
      setExpResults(rows);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate experience report';
      setReportError(msg);
    } finally {
      setExpLoading(false);
    }
  };

  const handleSalaryReport = async (e: React.FormEvent) => {
    e.preventDefault();
    setReportError('');
    const minSal = Number(salaryInput);
    if (salaryInput.trim() === '' || !Number.isFinite(minSal) || minSal < 0) {
      setReportError('Enter a valid minimum salary.');
      return;
    }
    setSalaryLoading(true);
    try {
      const rows = await api.getReportSalaryV1(minSal);
      setSalaryResults(rows);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to generate salary report';
      setReportError(msg);
    } finally {
      setSalaryLoading(false);
    }
  };

  const renderResultTable = (rows: EmployeeDTO[], emptyMessage: string, includeActions = false) => {
    if (rows.length === 0) {
      return (
        <div className="mt-4 px-4 py-3 bg-white border border-slate-200 rounded text-sm text-slate-600">
          {emptyMessage}
        </div>
      );
    }
    return (
      <div className="mt-4 overflow-x-auto bg-white border border-slate-200 rounded">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="bg-[#eef3f8] border-b border-slate-200 text-xs font-semibold text-slate-800">
              <th className="py-3 px-4 whitespace-nowrap">Employee No</th>
              <th className="py-3 px-4 whitespace-nowrap">Employee Name</th>
              <th className="py-3 px-4 whitespace-nowrap">Date of Joining</th>
              <th className="py-3 px-4 whitespace-nowrap">Gender</th>
              <th className="py-3 px-4 whitespace-nowrap">Basic Salary</th>
              {includeActions && <th className="py-3 px-4 whitespace-nowrap">Actions</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {rows.map((emp) => (
              <tr key={emp.empNo} className="even:bg-[#f7f7f7] hover:bg-slate-100/80 transition-colors">
                <td className="py-3 px-4 tabular-nums text-slate-800 whitespace-nowrap">{emp.empNo}</td>
                <td className="py-3 px-4 text-slate-900 whitespace-nowrap">{emp.empName}</td>
                <td className="py-3 px-4 tabular-nums text-slate-700 whitespace-nowrap">{formatDate(emp.doj)}</td>
                <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{emp.gender}</td>
                <td className="py-3 px-4 tabular-nums text-slate-900 whitespace-nowrap">
                  {formatCurrency(emp.bsalary)}
                </td>
                {includeActions && (
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleStartEdit(emp)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-900 bg-[#ffc107] hover:bg-[#e0a800] rounded transition-colors"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingEmp(emp)}
                        className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#dc3545] hover:bg-[#bb2d3b] rounded transition-colors"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

  const navItems: Array<{ id: ActiveTab; label: string }> = [
    { id: 'dashboard', label: 'Dashboard' },
    { id: 'add', label: 'Add Employee' },
    { id: 'view', label: 'View Employees' },
    { id: 'search', label: 'Search Employee' },
    { id: 'reports', label: 'Reports' },
  ];

  const effectiveTab = activeTab === 'edit' ? 'view' : activeTab;

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f7fb] text-slate-900">
      <div className="flex-1 w-full max-w-[1160px] mx-auto px-4 sm:px-8 py-5 flex flex-col">
        {/* Header & Subtitle + Tab Navigation */}
        <header>
          <h1 className="text-3xl sm:text-4xl font-normal text-slate-900 tracking-tight">
            Employee Management System
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Manage employee records efficiently
          </p>

          <nav className="mt-5 pb-3 border-b border-slate-200 flex flex-wrap items-center gap-5 sm:gap-6 text-sm" aria-label="Primary navigation">
            {navItems.map((item) => {
              const isActive = effectiveTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`pb-1 transition-colors border-b-2 whitespace-nowrap ${
                    isActive
                      ? 'font-semibold text-slate-900 border-[#0d6efd]'
                      : 'text-slate-600 border-transparent hover:text-[#0d6efd]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </header>

        {/* Active View Content (Each nav tab renders its own page) */}
        <main className="flex-1 py-6">
          {/* 1. Dashboard Page */}
          {activeTab === 'dashboard' && (
            <section>
              <h2 className="text-2xl sm:text-[28px] font-normal text-slate-900">Dashboard</h2>
              <div className="mt-2 text-lg font-normal text-slate-800">Total Employees</div>
              <div className="mt-1 text-3xl font-normal text-slate-900 tabular-nums">
                {loading ? '...' : employees.length}
              </div>
              <button
                type="button"
                onClick={() => loadEmployees(true)}
                disabled={loading}
                className="mt-3 px-3.5 py-2 text-sm font-normal text-white bg-[#0d6efd] hover:bg-[#0b5ed7] rounded transition-colors disabled:opacity-60"
              >
                {loading ? 'Refreshing...' : 'Refresh Dashboard'}
              </button>
            </section>
          )}

          {/* 2. Add Employee Page */}
          {activeTab === 'add' && (
            <section>
              <h2 className="text-2xl sm:text-[28px] font-normal text-slate-900 mb-4">Add Employee</h2>
              <form onSubmit={handleAddSubmit} className="space-y-4">
                {addError && (
                  <div role="alert" className="px-4 py-2.5 bg-rose-50 border border-rose-200 rounded text-sm text-rose-700">
                    {addError}
                  </div>
                )}
                <div>
                  <label htmlFor="add-emp-name" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Employee Name
                  </label>
                  <input
                    id="add-emp-name"
                    type="text"
                    value={addName}
                    onChange={(e) => setAddName(e.target.value)}
                    placeholder="Enter employee name"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-[#0d6efd]/30 focus:border-[#0d6efd]"
                  />
                </div>

                <div>
                  <label htmlFor="add-emp-doj" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Date of Joining
                  </label>
                  <input
                    id="add-emp-doj"
                    type="date"
                    max={todayIso}
                    value={addDoj}
                    onChange={(e) => setAddDoj(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0d6efd]/30 focus:border-[#0d6efd]"
                  />
                </div>

                <div>
                  <label htmlFor="add-emp-gender" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Gender
                  </label>
                  <select
                    id="add-emp-gender"
                    value={addGender}
                    onChange={(e) => setAddGender(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-[#0d6efd]/30 focus:border-[#0d6efd]"
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="add-emp-salary" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Basic Salary
                  </label>
                  <input
                    id="add-emp-salary"
                    type="number"
                    min="1"
                    step="0.01"
                    value={addSalary}
                    onChange={(e) => setAddSalary(e.target.value)}
                    placeholder="Enter basic salary"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0d6efd]/30 focus:border-[#0d6efd]"
                  />
                </div>

                <div className="pt-1 flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={addSaving}
                    className="px-3.5 py-2 text-sm font-normal text-white bg-[#0d6efd] hover:bg-[#0b5ed7] rounded transition-colors disabled:opacity-60"
                  >
                    {addSaving ? 'Adding...' : 'Add Employee'}
                  </button>
                  <button
                    type="button"
                    onClick={handleResetAdd}
                    disabled={addSaving}
                    className="px-3.5 py-2 text-sm font-normal text-white bg-[#6c757d] hover:bg-[#5c636a] rounded transition-colors"
                  >
                    Reset
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* 3. View Employees Page */}
          {activeTab === 'view' && (
            <section>
              <h2 className="text-2xl sm:text-[28px] font-normal text-slate-900">View Employees</h2>
              <button
                type="button"
                onClick={() => loadEmployees(true)}
                disabled={loading}
                className="mt-2.5 mb-4 px-3.5 py-2 text-sm font-normal text-white bg-[#0d6efd] hover:bg-[#0b5ed7] rounded transition-colors disabled:opacity-60"
              >
                {loading ? 'Refreshing...' : 'Refresh Employees'}
              </button>

              <div className="overflow-x-auto bg-white border border-slate-200 rounded">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="bg-[#eef3f8] border-b border-slate-200 text-xs font-semibold text-slate-800">
                      <th className="py-3 px-4 whitespace-nowrap">Employee No</th>
                      <th className="py-3 px-4 whitespace-nowrap">Employee Name</th>
                      <th className="py-3 px-4 whitespace-nowrap">Date of Joining</th>
                      <th className="py-3 px-4 whitespace-nowrap">Gender</th>
                      <th className="py-3 px-4 whitespace-nowrap">Basic Salary</th>
                      <th className="py-3 px-4 whitespace-nowrap">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {loading && employees.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 px-4 text-center text-slate-500">
                          Loading employees...
                        </td>
                      </tr>
                    ) : employees.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-8 px-4 text-center text-slate-500">
                          No employee records found. Add a new employee from the Add Employee tab.
                        </td>
                      </tr>
                    ) : (
                      employees.map((emp) => (
                        <tr key={emp.empNo} className="even:bg-[#f7f7f7] hover:bg-slate-100/80 transition-colors">
                          <td className="py-3 px-4 text-slate-800 tabular-nums whitespace-nowrap">{emp.empNo}</td>
                          <td className="py-3 px-4 text-slate-900 whitespace-nowrap">{emp.empName}</td>
                          <td className="py-3 px-4 text-slate-700 tabular-nums whitespace-nowrap">
                            {formatDate(emp.doj)}
                          </td>
                          <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{emp.gender}</td>
                          <td className="py-3 px-4 text-slate-900 tabular-nums whitespace-nowrap">
                            {formatCurrency(emp.bsalary)}
                          </td>
                          <td className="py-2.5 px-4 whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => handleStartEdit(emp)}
                                className="px-2.5 py-1.5 text-xs font-medium text-slate-900 bg-[#ffc107] hover:bg-[#e0a800] rounded transition-colors"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeletingEmp(emp)}
                                className="px-2.5 py-1.5 text-xs font-medium text-white bg-[#dc3545] hover:bg-[#bb2d3b] rounded transition-colors"
                              >
                                Delete
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* 4. Edit Employee Details Page (opened via Edit button in View Employees or Search) */}
          {activeTab === 'edit' && (
            <section>
              <h2 className="text-2xl sm:text-[28px] font-normal text-slate-900 mb-4">Edit Employee Details</h2>
              <form onSubmit={handleEditSubmit} className="space-y-4">
                {editError && (
                  <div role="alert" className="px-4 py-2.5 bg-rose-50 border border-rose-200 rounded text-sm text-rose-700">
                    {editError}
                  </div>
                )}
                <div>
                  <label htmlFor="edit-emp-no" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Employee Number
                  </label>
                  <input
                    id="edit-emp-no"
                    type="text"
                    readOnly
                    value={editEmpNo}
                    className="w-full px-3 py-2 text-sm bg-slate-100 border border-slate-200 rounded tabular-nums text-slate-700 focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="edit-emp-name" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Employee Name
                  </label>
                  <input
                    id="edit-emp-name"
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-[#198754]/30 focus:border-[#198754]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-emp-doj" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Date of Joining
                  </label>
                  <input
                    id="edit-emp-doj"
                    type="date"
                    max={todayIso}
                    value={editDoj}
                    onChange={(e) => setEditDoj(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded tabular-nums focus:outline-none focus:ring-2 focus:ring-[#198754]/30 focus:border-[#198754]"
                  />
                </div>

                <div>
                  <label htmlFor="edit-emp-gender" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Gender
                  </label>
                  <select
                    id="edit-emp-gender"
                    value={editGender}
                    onChange={(e) => setEditGender(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-[#198754]/30 focus:border-[#198754]"
                  >
                    <option value="">Select Gender</option>
                    <option value="Male">Male</option>
                    <option value="Female">Female</option>
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="edit-emp-salary" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Basic Salary
                  </label>
                  <input
                    id="edit-emp-salary"
                    type="number"
                    min="1"
                    step="0.01"
                    value={editSalary}
                    onChange={(e) => setEditSalary(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded tabular-nums focus:outline-none focus:ring-2 focus:ring-[#198754]/30 focus:border-[#198754]"
                  />
                </div>

                <div className="pt-1 flex items-center gap-2">
                  <button
                    type="submit"
                    disabled={editSaving}
                    className="px-3.5 py-2 text-sm font-normal text-white bg-[#198754] hover:bg-[#157347] rounded transition-colors disabled:opacity-60"
                  >
                    {editSaving ? 'Updating...' : 'Update Employee'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    disabled={editSaving}
                    className="px-3.5 py-2 text-sm font-normal text-white bg-[#6c757d] hover:bg-[#5c636a] rounded transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* 5. Search Employee Page */}
          {activeTab === 'search' && (
            <section>
              <h2 className="text-2xl sm:text-[28px] font-normal text-slate-900 mb-3">Search Employee</h2>
              <form onSubmit={handleSearchEmployee}>
                <label htmlFor="search-emp-no" className="block text-sm font-semibold text-slate-800 mb-1.5">
                  Enter Employee Number
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                  <input
                    id="search-emp-no"
                    type="text"
                    value={searchEmpNo}
                    onChange={(e) => setSearchEmpNo(e.target.value)}
                    placeholder="Enter employee number"
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0d6efd]/30 focus:border-[#0d6efd]"
                  />
                  <button
                    type="submit"
                    disabled={searching}
                    className="w-full px-4 py-2 text-sm font-normal text-white bg-[#0d6efd] hover:bg-[#0b5ed7] rounded transition-colors disabled:opacity-60"
                  >
                    {searching ? 'Searching...' : 'Search'}
                  </button>
                </div>
              </form>

              {searchError && (
                <div className="mt-4 px-4 py-2.5 bg-rose-50 border border-rose-200 rounded text-sm text-rose-700">
                  {searchError}
                </div>
              )}

              {searchResult && renderResultTable([searchResult], 'No matching employee found.', true)}
            </section>
          )}

          {/* 6. Employee Reports Page */}
          {activeTab === 'reports' && (
            <section className="space-y-5">
              <div>
                <h2 className="text-2xl sm:text-[28px] font-normal text-slate-900 mb-2.5">Employee Reports</h2>
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveReport('prefix');
                      setReportError('');
                    }}
                    className={`px-3 py-1 text-sm border rounded-[2px] transition-colors ${
                      activeReport === 'prefix'
                        ? 'bg-[#0d6efd] text-white border-[#0d6efd]'
                        : 'bg-[#efefef] text-slate-900 border-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    Name Prefix
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveReport('experience');
                      setReportError('');
                    }}
                    className={`px-3 py-1 text-sm border rounded-[2px] transition-colors ${
                      activeReport === 'experience'
                        ? 'bg-[#0d6efd] text-white border-[#0d6efd]'
                        : 'bg-[#efefef] text-slate-900 border-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    Experience
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveReport('salary');
                      setReportError('');
                    }}
                    className={`px-3 py-1 text-sm border rounded-[2px] transition-colors ${
                      activeReport === 'salary'
                        ? 'bg-[#0d6efd] text-white border-[#0d6efd]'
                        : 'bg-[#efefef] text-slate-900 border-slate-500 hover:bg-slate-200'
                    }`}
                  >
                    Salary
                  </button>
                </div>
              </div>

              {reportError && (
                <div role="alert" className="px-4 py-2.5 bg-rose-50 border border-rose-200 rounded text-sm text-rose-700">
                  {reportError}
                </div>
              )}

              {activeReport === 'prefix' && (
                <div>
                  <h3 className="text-xl sm:text-2xl font-normal text-slate-900 mb-2">Search by Name Prefix</h3>
                  <form onSubmit={handlePrefixReport}>
                    <label htmlFor="report-prefix" className="block text-sm font-semibold text-slate-800 mb-1.5">
                      Enter Name Prefix
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                      <input
                        id="report-prefix"
                        type="text"
                        value={prefixInput}
                        onChange={(e) => setPrefixInput(e.target.value)}
                        placeholder="Enter starting letters"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-[#0d6efd]/30 focus:border-[#0d6efd]"
                      />
                      <button
                        type="submit"
                        disabled={prefixLoading}
                        className="w-full px-4 py-2 text-sm font-normal text-white bg-[#0d6efd] hover:bg-[#0b5ed7] rounded transition-colors disabled:opacity-60"
                      >
                        {prefixLoading ? 'Generating...' : 'Generate Report'}
                      </button>
                    </div>
                  </form>
                  {prefixResults !== null &&
                    renderResultTable(prefixResults, `No employees found starting with "${prefixInput}".`)}
                </div>
              )}

              {activeReport === 'experience' && (
                <div>
                  <h3 className="text-xl sm:text-2xl font-normal text-slate-900 mb-2">Search by Experience</h3>
                  <form onSubmit={handleExperienceReport}>
                    <label htmlFor="report-exp" className="block text-sm font-semibold text-slate-800 mb-1.5">
                      Minimum Experience (Years)
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                      <input
                        id="report-exp"
                        type="number"
                        min="0"
                        step="0.5"
                        value={expInput}
                        onChange={(e) => setExpInput(e.target.value)}
                        placeholder="Enter years"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0d6efd]/30 focus:border-[#0d6efd]"
                      />
                      <button
                        type="submit"
                        disabled={expLoading}
                        className="w-full px-4 py-2 text-sm font-normal text-white bg-[#0d6efd] hover:bg-[#0b5ed7] rounded transition-colors disabled:opacity-60"
                      >
                        {expLoading ? 'Generating...' : 'Generate Report'}
                      </button>
                    </div>
                  </form>
                  {expResults !== null &&
                    renderResultTable(expResults, `No employees found with at least ${expInput} year(s) of experience.`)}
                </div>
              )}

              {activeReport === 'salary' && (
                <div>
                  <h3 className="text-xl sm:text-2xl font-normal text-slate-900 mb-2">Search by Minimum Salary</h3>
                  <form onSubmit={handleSalaryReport}>
                    <label htmlFor="report-salary" className="block text-sm font-semibold text-slate-800 mb-1.5">
                      Minimum Salary
                    </label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                      <input
                        id="report-salary"
                        type="number"
                        min="0"
                        step="1000"
                        value={salaryInput}
                        onChange={(e) => setSalaryInput(e.target.value)}
                        placeholder="Enter minimum salary"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded tabular-nums focus:outline-none focus:ring-2 focus:ring-[#0d6efd]/30 focus:border-[#0d6efd]"
                      />
                      <button
                        type="submit"
                        disabled={salaryLoading}
                        className="w-full px-4 py-2 text-sm font-normal text-white bg-[#0d6efd] hover:bg-[#0b5ed7] rounded transition-colors disabled:opacity-60"
                      >
                        {salaryLoading ? 'Generating...' : 'Generate Report'}
                      </button>
                    </div>
                  </form>
                  {salaryResults !== null &&
                    renderResultTable(salaryResults, `No employees found with salary >= ${salaryInput}.`)}
                </div>
              )}
            </section>
          )}
        </main>

        {/* Footer */}
        <footer className="pt-4 pb-2 border-t border-slate-200 text-sm text-slate-600">
          Employee Management System
        </footer>
      </div>

      <ConfirmModal
        open={Boolean(deletingEmp)}
        title="Delete Employee"
        message={`Are you sure you want to delete Employee #${deletingEmp?.empNo} (${deletingEmp?.empName})?`}
        confirmLabel="Delete"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeletingEmp(null)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
