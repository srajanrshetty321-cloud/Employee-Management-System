import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Plus, RefreshCw, UserCheck, UserMinus, Users, Wallet } from 'lucide-react';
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
  const [editStatus, setEditStatus] = useState('Active');
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState('');
  const [togglingEmpNo, setTogglingEmpNo] = useState<number | null>(null);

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
    setEditStatus(emp.status || 'Active');
    setActiveTab('edit');
  };

  const handleCancelEdit = () => {
    setEditEmpNo('');
    setEditName('');
    setEditDoj('');
    setEditGender('');
    setEditSalary('');
    setEditStatus('Active');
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
        status: editStatus,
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

  const handleToggleMemberStatus = async (emp: EmployeeDTO) => {
    const nextStatus = emp.status === 'Active' ? 'Inactive' : 'Active';
    setTogglingEmpNo(emp.empNo);
    try {
      const updated = await api.updateEmployeeStatusV1(emp.empNo, nextStatus);
      setEmployees((prev) => prev.map((item) => (item.empNo === updated.empNo ? updated : item)));
      addToast(
        'success',
        `${updated.empName} marked ${nextStatus === 'Active' ? 'Active' : 'Offline (Inactive)'}.`
      );
    } catch (err) {
      addToast('error', err instanceof Error ? err.message : 'Failed to update member status');
    } finally {
      setTogglingEmpNo(null);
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

  const dashboardMetrics = useMemo(() => {
    const total = employees.length;
    const totalPayroll = employees.reduce((sum, e) => sum + (Number(e.bsalary) || 0), 0);
    const avgSalary = total > 0 ? Math.round(totalPayroll / total) : 0;
    const maleCount = employees.filter((e) => e.gender === 'Male').length;
    const femaleCount = employees.filter((e) => e.gender === 'Female').length;
    const otherCount = employees.filter((e) => e.gender !== 'Male' && e.gender !== 'Female').length;

    const activeMembers = employees.filter((e) => (e.status || 'Active') === 'Active');
    const offlineMembers = employees.filter((e) => (e.status || 'Active') !== 'Active');
    const activePercent = total > 0 ? Math.round((activeMembers.length / total) * 100) : 0;

    const inactiveCount = offlineMembers.filter((e) => e.status === 'Inactive').length;
    const onLeaveCount = offlineMembers.filter((e) => e.status === 'On Leave').length;
    const probationCount = offlineMembers.filter((e) => e.status === 'Probation').length;

    const sortedBySalary = [...employees].sort((a, b) => (Number(b.bsalary) || 0) - (Number(a.bsalary) || 0));
    const highestPaid = sortedBySalary[0] || null;
    const lowestPaid = sortedBySalary[sortedBySalary.length - 1] || null;

    const totalExp = employees.reduce((sum, e) => sum + (Number(e.experience) || 0), 0);
    const avgExperience = total > 0 ? (totalExp / total).toFixed(1) : '0.0';

    const currentYearPrefix = `${new Date().getFullYear()}-`;
    const joinedThisYear = employees.filter((e) => (e.doj || '').startsWith(currentYearPrefix)).length;

    const recentEmployees = [...employees]
      .sort((a, b) => b.empNo - a.empNo)
      .slice(0, 5);

    return {
      total,
      totalPayroll,
      avgSalary,
      maleCount,
      femaleCount,
      otherCount,
      activeMembers,
      offlineMembers,
      activePercent,
      inactiveCount,
      onLeaveCount,
      probationCount,
      highestPaid,
      lowestPaid,
      avgExperience,
      joinedThisYear,
      recentEmployees,
    };
  }, [employees]);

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
            <section className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="text-2xl sm:text-[28px] font-normal text-slate-900">Dashboard</h2>
                  <p className="text-sm text-slate-600 mt-0.5">
                    Workforce availability, salary overview, and recent employee records
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => loadEmployees(true)}
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-normal text-white bg-[#0d6efd] hover:bg-[#0b5ed7] rounded transition-colors disabled:opacity-60 whitespace-nowrap"
                  >
                    <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
                    <span>{loading ? 'Refreshing...' : 'Refresh Dashboard'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('add')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-normal text-white bg-[#198754] hover:bg-[#157347] rounded transition-colors whitespace-nowrap"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Employee</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('view')}
                    className="px-3.5 py-2 text-sm font-normal text-slate-700 bg-white hover:bg-slate-100 border border-slate-300 rounded transition-colors whitespace-nowrap"
                  >
                    View All
                  </button>
                </div>
              </div>

              {/* 4 KPI Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200 rounded p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    <span>Total Employees</span>
                    <Users className="w-4 h-4 text-[#0d6efd]" />
                  </div>
                  <div className="mt-2 text-3xl font-normal text-slate-900 tabular-nums">
                    {loading && employees.length === 0 ? '...' : dashboardMetrics.total}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">
                    {dashboardMetrics.maleCount} Male · {dashboardMetrics.femaleCount} Female
                    {dashboardMetrics.otherCount > 0 ? ` · ${dashboardMetrics.otherCount} Other` : ''}
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    <span>Active Members</span>
                    <UserCheck className="w-4 h-4 text-[#198754]" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-3xl font-normal text-slate-900 tabular-nums">
                      {loading && employees.length === 0 ? '...' : dashboardMetrics.activeMembers.length}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-[#198754] tabular-nums">
                      <span className="w-2 h-2 rounded-full bg-[#198754]" />
                      {dashboardMetrics.activePercent}% active
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500">Currently working &amp; online</div>
                </div>

                <div className="bg-white border border-slate-200 rounded p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    <span>Offline Members</span>
                    <UserMinus className="w-4 h-4 text-[#6c757d]" />
                  </div>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="text-3xl font-normal text-slate-900 tabular-nums">
                      {loading && employees.length === 0 ? '...' : dashboardMetrics.offlineMembers.length}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 tabular-nums">
                      <span className="w-2 h-2 rounded-full bg-slate-400" />
                      {100 - dashboardMetrics.activePercent}% away
                    </span>
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">
                    {dashboardMetrics.inactiveCount} Inactive · {dashboardMetrics.onLeaveCount} On Leave · {dashboardMetrics.probationCount} Probation
                  </div>
                </div>

                <div className="bg-white border border-slate-200 rounded p-4">
                  <div className="flex items-center justify-between text-xs font-semibold text-slate-500 uppercase tracking-wide">
                    <span>Average Basic Salary</span>
                    <Wallet className="w-4 h-4 text-[#0d6efd]" />
                  </div>
                  <div className="mt-2 text-3xl font-normal text-slate-900 tabular-nums">
                    {loading && employees.length === 0 ? '...' : formatCurrency(dashboardMetrics.avgSalary)}
                  </div>
                  <div className="mt-1 text-xs text-slate-500 tabular-nums">
                    Total Payroll: {formatCurrency(dashboardMetrics.totalPayroll)}
                  </div>
                </div>
              </div>

              {/* Active Members, Offline Members, and Workforce Quick Details */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
                {/* Active Members */}
                <div className="bg-white border border-slate-200 rounded flex flex-col">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-[#eef3f8]">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-[#198754]" />
                      <h3 className="text-sm font-semibold text-slate-900">
                        Active Members ({dashboardMetrics.activeMembers.length})
                      </h3>
                    </div>
                    <span className="text-xs text-slate-600">On duty</span>
                  </div>

                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto flex-1">
                    {dashboardMetrics.activeMembers.length === 0 ? (
                      <div className="p-4 text-sm text-slate-500">No active members found.</div>
                    ) : (
                      dashboardMetrics.activeMembers.map((emp) => (
                        <div key={emp.empNo} className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="w-2 h-2 rounded-full bg-[#198754] shrink-0" />
                              <span className="text-sm font-medium text-slate-900 truncate">{emp.empName}</span>
                            </div>
                            <div className="text-xs text-slate-500 pl-4 truncate tabular-nums">
                              #{emp.empNo} · {emp.designation || 'Staff'} · {formatCurrency(emp.bsalary)}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={togglingEmpNo === emp.empNo}
                            onClick={() => handleToggleMemberStatus(emp)}
                            className="px-2 py-1 text-xs text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded transition-colors shrink-0 disabled:opacity-50"
                          >
                            Set Offline
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Offline Members */}
                <div className="bg-white border border-slate-200 rounded flex flex-col">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-[#eef3f8]">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-400" />
                      <h3 className="text-sm font-semibold text-slate-900">
                        Offline Members ({dashboardMetrics.offlineMembers.length})
                      </h3>
                    </div>
                    <span className="text-xs text-slate-600">Inactive / Away</span>
                  </div>

                  <div className="divide-y divide-slate-100 max-h-72 overflow-y-auto flex-1">
                    {dashboardMetrics.offlineMembers.length === 0 ? (
                      <div className="p-4 text-sm text-slate-500">All members are currently active.</div>
                    ) : (
                      dashboardMetrics.offlineMembers.map((emp) => (
                        <div key={emp.empNo} className="px-4 py-2.5 flex items-center justify-between gap-2 hover:bg-slate-50">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span
                                className={`w-2 h-2 rounded-full shrink-0 ${
                                  emp.status === 'On Leave'
                                    ? 'bg-[#ffc107]'
                                    : emp.status === 'Probation'
                                      ? 'bg-[#0d6efd]'
                                      : 'bg-slate-400'
                                }`}
                              />
                              <span className="text-sm font-medium text-slate-900 truncate">{emp.empName}</span>
                            </div>
                            <div className="text-xs text-slate-500 pl-4 truncate tabular-nums">
                              #{emp.empNo} · {emp.status} · {emp.designation || 'Staff'}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={togglingEmpNo === emp.empNo}
                            onClick={() => handleToggleMemberStatus(emp)}
                            className="px-2 py-1 text-xs text-white bg-[#198754] hover:bg-[#157347] rounded transition-colors shrink-0 disabled:opacity-50"
                          >
                            Set Active
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>

                {/* Little Things / Workforce Highlights */}
                <div className="bg-white border border-slate-200 rounded flex flex-col">
                  <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between bg-[#eef3f8]">
                    <h3 className="text-sm font-semibold text-slate-900">Quick Highlights</h3>
                    <span className="text-xs text-slate-600">Summary</span>
                  </div>

                  <div className="p-4 space-y-3 text-sm flex-1">
                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <span className="text-slate-600">Total Payroll</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {formatCurrency(dashboardMetrics.totalPayroll)}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <span className="text-slate-600">Highest Salary</span>
                      <span className="text-right tabular-nums">
                        <span className="font-semibold text-slate-900">
                          {dashboardMetrics.highestPaid ? formatCurrency(dashboardMetrics.highestPaid.bsalary) : '—'}
                        </span>
                        {dashboardMetrics.highestPaid && (
                          <span className="block text-xs text-slate-500">{dashboardMetrics.highestPaid.empName}</span>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <span className="text-slate-600">Lowest Salary</span>
                      <span className="text-right tabular-nums">
                        <span className="font-semibold text-slate-900">
                          {dashboardMetrics.lowestPaid ? formatCurrency(dashboardMetrics.lowestPaid.bsalary) : '—'}
                        </span>
                        {dashboardMetrics.lowestPaid && (
                          <span className="block text-xs text-slate-500">{dashboardMetrics.lowestPaid.empName}</span>
                        )}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-100">
                      <span className="text-slate-600">Avg. Experience</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {dashboardMetrics.avgExperience} yrs
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-600">Joined This Year</span>
                      <span className="font-semibold text-slate-900 tabular-nums">
                        {dashboardMetrics.joinedThisYear} members
                      </span>
                    </div>
                  </div>

                  <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveReport('salary');
                        setActiveTab('reports');
                      }}
                      className="font-medium text-[#0d6efd] hover:underline"
                    >
                      Salary Report →
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveReport('experience');
                        setActiveTab('reports');
                      }}
                      className="font-medium text-[#0d6efd] hover:underline"
                    >
                      Experience Report →
                    </button>
                  </div>
                </div>
              </div>

              {/* Recent Employees Table */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-lg font-semibold text-slate-900">Recent Employees</h3>
                  <button
                    type="button"
                    onClick={() => setActiveTab('view')}
                    className="text-xs font-medium text-[#0d6efd] hover:underline"
                  >
                    Manage All Records →
                  </button>
                </div>

                {dashboardMetrics.recentEmployees.length === 0 ? (
                  <div className="mt-2 px-4 py-3 bg-white border border-slate-200 rounded text-sm text-slate-600">
                    No employees added yet. Click Add Employee to create a record.
                  </div>
                ) : (
                  <div className="overflow-x-auto bg-white border border-slate-200 rounded">
                    <table className="w-full text-left border-collapse text-sm">
                      <thead>
                        <tr className="bg-[#eef3f8] border-b border-slate-200 text-xs font-semibold text-slate-800">
                          <th className="py-3 px-4 whitespace-nowrap">Employee No</th>
                          <th className="py-3 px-4 whitespace-nowrap">Employee Name</th>
                          <th className="py-3 px-4 whitespace-nowrap">Status</th>
                          <th className="py-3 px-4 whitespace-nowrap">Date of Joining</th>
                          <th className="py-3 px-4 whitespace-nowrap">Gender</th>
                          <th className="py-3 px-4 whitespace-nowrap">Basic Salary</th>
                          <th className="py-3 px-4 whitespace-nowrap">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {dashboardMetrics.recentEmployees.map((emp) => {
                          const isActive = (emp.status || 'Active') === 'Active';
                          return (
                            <tr key={emp.empNo} className="even:bg-[#f7f7f7] hover:bg-slate-100/80 transition-colors">
                              <td className="py-3 px-4 tabular-nums text-slate-800 whitespace-nowrap">{emp.empNo}</td>
                              <td className="py-3 px-4 text-slate-900 whitespace-nowrap">{emp.empName}</td>
                              <td className="py-3 px-4 whitespace-nowrap">
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
                                  <span
                                    className={`w-2 h-2 rounded-full ${
                                      isActive
                                        ? 'bg-[#198754]'
                                        : emp.status === 'On Leave'
                                          ? 'bg-[#ffc107]'
                                          : 'bg-slate-400'
                                    }`}
                                  />
                                  <span>{isActive ? 'Active' : `Offline (${emp.status})`}</span>
                                </span>
                              </td>
                              <td className="py-3 px-4 tabular-nums text-slate-700 whitespace-nowrap">
                                {formatDate(emp.doj)}
                              </td>
                              <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{emp.gender}</td>
                              <td className="py-3 px-4 tabular-nums text-slate-900 whitespace-nowrap">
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
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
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

                <div>
                  <label htmlFor="edit-emp-status" className="block text-sm font-semibold text-slate-800 mb-1.5">
                    Member Status
                  </label>
                  <select
                    id="edit-emp-status"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                    className="w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded focus:outline-none focus:ring-2 focus:ring-[#198754]/30 focus:border-[#198754]"
                  >
                    <option value="Active">Active (Online)</option>
                    <option value="Inactive">Inactive (Offline)</option>
                    <option value="On Leave">On Leave (Offline)</option>
                    <option value="Probation">Probation (Offline)</option>
                  </select>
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
