import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  Edit2,
  FileSearch,
  MinusCircle,
  PlusCircle,
  RefreshCw,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import type { Department, Employee, EmployeeDTO, PaginationMeta } from '../types';
import { exportEmployeesToCsv, formatCurrency } from '../utils/format';
import { ConfirmModal } from '../components/ConfirmModal';

interface EmployeesPageProps {
  departments: Department[];
  refreshTrigger: number;
  externalSearch?: string;
  onExternalSearchSync?: (q: string) => void;
  onRefresh?: () => void;
  onAddEmployee: () => void;
  onEditEmployee: (employee: Employee) => void;
  onViewEmployee: (id: number) => void;
  onDeleteEmployee: (employee: Employee) => void;
  onToast: (type: 'success' | 'error', message: string) => void;
}

function formatNumericEmpNo(code: string | undefined, fallbackId: number): string {
  if (!code) return String(100 + fallbackId);
  const stripped = code.replace(/^EMP-/i, '').trim();
  return stripped || String(100 + fallbackId);
}

function formatTableSalary(amount: number): string {
  return (
    '₹' +
    new Intl.NumberFormat('en-IN', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount || 0)
  );
}

export const EmployeesPage: React.FC<EmployeesPageProps> = ({
  departments,
  refreshTrigger,
  externalSearch = '',
  onExternalSearchSync,
  onRefresh,
  onAddEmployee,
  onEditEmployee,
  onViewEmployee,
  onDeleteEmployee,
  onToast,
}) => {
  const todayIso = new Date().toISOString().slice(0, 10);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [pagination, setPagination] = useState<PaginationMeta>({
    total: 0,
    page: 1,
    limit: 5,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Quick Add New Employee Form (POST /api/v1/employees)
  const [quickName, setQuickName] = useState('');
  const [quickDoj, setQuickDoj] = useState('');
  const [dojFocused, setDojFocused] = useState(false);
  const [quickGender, setQuickGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [quickSalary, setQuickSalary] = useState('');
  const [salaryCurrency, setSalaryCurrency] = useState<'INR' | 'USD'>('INR');
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickError, setQuickError] = useState('');

  // Search, Filters & Sorting
  const [searchInput, setSearchInput] = useState(externalSearch);
  const [appliedSearch, setAppliedSearch] = useState(externalSearch);
  const [department, setDepartment] = useState('all');
  const [status, setStatus] = useState('all');
  const [showReportsBar, setShowReportsBar] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [minSalary, setMinSalary] = useState('');
  const [maxSalary, setMaxSalary] = useState('');
  const [minExp, setMinExp] = useState('');
  const [maxExp, setMaxExp] = useState('');
  const [joinedFrom, setJoinedFrom] = useState('');
  const [joinedTo, setJoinedTo] = useState('');
  const [sortBy, setSortBy] = useState('joining_date');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [page, setPage] = useState(1);
  const [limit] = useState(5);
  const [exporting, setExporting] = useState(false);

  // Spec Report Queries (/api/v1/employees/reports/*)
  const [reportPrefix, setReportPrefix] = useState('');
  const [reportYears, setReportYears] = useState('');
  const [reportMinSalary, setReportMinSalary] = useState('');
  const [activeSpecReport, setActiveSpecReport] = useState<{
    label: string;
    rows: EmployeeDTO[];
  } | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  // Row Multi-Select & Bulk Delete
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [bulkConfirmOpen, setBulkConfirmOpen] = useState(false);
  const [bulkDeleting, setBulkDeleting] = useState(false);

  useEffect(() => {
    setSearchInput(externalSearch);
    setAppliedSearch(externalSearch);
    setActiveSpecReport(null);
    setPage(1);
  }, [externalSearch]);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getEmployees({
        search: appliedSearch,
        department,
        status,
        minSalary,
        maxSalary,
        minExp,
        maxExp,
        joinedFrom,
        joinedTo,
        sortBy,
        sortOrder,
        page,
        limit,
      });
      setEmployees(res.employees);
      setPagination(res.pagination);
      setSelectedIds([]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load employees');
    } finally {
      setLoading(false);
    }
  }, [
    appliedSearch,
    department,
    status,
    minSalary,
    maxSalary,
    minExp,
    maxExp,
    joinedFrom,
    joinedTo,
    sortBy,
    sortOrder,
    page,
    limit,
  ]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchEmployees();
    }, 100);
    return () => clearTimeout(timer);
  }, [fetchEmployees, refreshTrigger]);

  const handleQuickReset = () => {
    setQuickName('');
    setQuickDoj('');
    setDojFocused(false);
    setQuickGender('Male');
    setQuickSalary('');
    setSalaryCurrency('INR');
    setQuickError('');
  };

  const handleQuickSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickError('');

    const trimmedName = quickName.trim();
    const numericInput = Number(quickSalary);

    if (!trimmedName || trimmedName.length < 2) {
      setQuickError('Employee Name (EmpName) is required (minimum 2 characters).');
      return;
    }
    if (!quickDoj || !/^\d{4}-\d{2}-\d{2}$/.test(quickDoj)) {
      setQuickError('Date of Joining (DoJ) must be in YYYY-MM-DD format.');
      return;
    }
    if (quickDoj > todayIso) {
      setQuickError('Date of Joining (DoJ) cannot be in the future.');
      return;
    }
    if (!Number.isFinite(numericInput) || numericInput <= 0) {
      setQuickError('Basic Salary (Bsalary) must be greater than 0.');
      return;
    }

    const bsalaryInr = salaryCurrency === 'USD' ? Math.round(numericInput * 84 * 100) / 100 : numericInput;

    setQuickSaving(true);
    try {
      const created = await api.createEmployeeV1({
        empName: trimmedName,
        doj: quickDoj,
        gender: quickGender,
        bsalary: bsalaryInr,
      });
      onToast('success', `Saved ${created.empName} (#${formatNumericEmpNo(created.employeeCode, created.empNo)}).`);
      handleQuickReset();
      setActiveSpecReport(null);
      setPage(1);
      fetchEmployees();
      onRefresh?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save employee';
      setQuickError(msg);
      onToast('error', msg);
    } finally {
      setQuickSaving(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const nextSearch = searchInput.trim();
    setActiveSpecReport(null);
    setAppliedSearch(nextSearch);
    onExternalSearchSync?.(nextSearch);
    setPage(1);
  };

  const handleClearAll = () => {
    setSearchInput('');
    setAppliedSearch('');
    onExternalSearchSync?.('');
    setDepartment('all');
    setStatus('all');
    setMinSalary('');
    setMaxSalary('');
    setMinExp('');
    setMaxExp('');
    setJoinedFrom('');
    setJoinedTo('');
    setReportPrefix('');
    setReportYears('');
    setReportMinSalary('');
    setActiveSpecReport(null);
    setSortBy('joining_date');
    setSortOrder('desc');
    setPage(1);
  };

  const handleRunSpecReport = async (type: 'prefix' | 'experience' | 'salary') => {
    setReportLoading(true);
    try {
      if (type === 'prefix') {
        const letter = reportPrefix.trim();
        if (!letter) {
          onToast('error', 'Enter starting letters for the Name Prefix report.');
          return;
        }
        const rows = await api.getReportPrefixV1(letter);
        setSelectedIds([]);
        setActiveSpecReport({
          label: `Name Prefix "${letter}"`,
          rows,
        });
      } else if (type === 'experience') {
        const years = Number(reportYears);
        if (reportYears.trim() === '' || !Number.isFinite(years) || years < 0) {
          onToast('error', 'Enter a non-negative number of years for the Experience report.');
          return;
        }
        const rows = await api.getReportExperienceV1(years);
        setSelectedIds([]);
        setActiveSpecReport({
          label: `Minimum ${years} yr(s) Experience`,
          rows,
        });
      } else {
        const minSal = Number(reportMinSalary);
        if (reportMinSalary.trim() === '' || !Number.isFinite(minSal) || minSal < 0) {
          onToast('error', 'Enter a valid minimum salary in ₹ for the Salary report.');
          return;
        }
        const rows = await api.getReportSalaryV1(minSal);
        setSelectedIds([]);
        setActiveSpecReport({
          label: `Basic Salary ≥ ${formatCurrency(minSal)}`,
          rows,
        });
      }
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to generate report');
    } finally {
      setReportLoading(false);
    }
  };

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortOrder(column === 'full_name' ? 'asc' : 'desc');
    }
    setPage(1);
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.getEmployees({
        search: appliedSearch,
        department,
        status,
        minSalary,
        maxSalary,
        minExp,
        maxExp,
        joinedFrom,
        joinedTo,
        sortBy,
        sortOrder,
        export: true,
      });
      if (res.employees.length === 0) {
        onToast('error', 'No employee records match the current filters to export.');
      } else {
        exportEmployeesToCsv(res.employees, 'employee_directory.csv');
        onToast('success', `Exported ${res.employees.length} employee record(s) to CSV.`);
      }
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'CSV export failed');
    } finally {
      setExporting(false);
    }
  };

  const handleEditById = async (id: number) => {
    try {
      const res = await api.getEmployee(id);
      onEditEmployee(res.employee);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load employee details');
    }
  };

  const handleDeleteById = async (id: number) => {
    try {
      const res = await api.getEmployee(id);
      onDeleteEmployee(res.employee);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to load employee details');
    }
  };

  const visibleRowIds = activeSpecReport
    ? activeSpecReport.rows.map((r) => r.empNo)
    : employees.map((e) => e.id);

  const allVisibleSelected =
    visibleRowIds.length > 0 && visibleRowIds.every((id) => selectedIds.includes(id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(visibleRowIds);
    }
  };

  const toggleSelectRow = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleConfirmBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setBulkDeleting(true);
    try {
      const res = await api.batchDeleteEmployeesV1(selectedIds);
      onToast('success', `Deleted ${res.deletedCount} selected employee record(s).`);
      setSelectedIds([]);
      setBulkConfirmOpen(false);
      setActiveSpecReport(null);
      fetchEmployees();
      onRefresh?.();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Batch delete failed');
    } finally {
      setBulkDeleting(false);
    }
  };

  const pageNumbers = Array.from({ length: pagination.totalPages }, (_, i) => i + 1);

  return (
    <div className="space-y-5">
      {/* Page Title Row */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight">
          Add Employee &amp; Manage Records
        </h1>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              fetchEmployees();
              onToast('success', 'Employee list refreshed.');
            }}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace Matching Snapshot */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Blue-Bordered Add New Employee Card */}
        <form
          onSubmit={handleQuickSave}
          className="lg:col-span-4 min-w-0 bg-white border-2 border-[#4e8cff] rounded-lg shadow-sm overflow-hidden"
        >
          <div className="px-5 py-3 border-b border-slate-200 bg-slate-50">
            <h2 className="text-base font-display font-semibold text-slate-800">
              Add New Employee
            </h2>
          </div>

          <div className="p-5 space-y-4">
            {quickError && (
              <div className="p-3 rounded-md bg-rose-50 border border-rose-200 text-xs text-rose-700">
                {quickError}
              </div>
            )}

            <div>
              <label htmlFor="quick-emp-name" className="block text-xs font-medium text-slate-700 mb-1.5">
                Employee Name (EmpName)
              </label>
              <input
                id="quick-emp-name"
                type="text"
                value={quickName}
                onChange={(e) => setQuickName(e.target.value)}
                placeholder="e.g., John Doe"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <label htmlFor="quick-emp-doj" className="block text-xs font-medium text-slate-700 mb-1.5">
                Date of Joining (DoJ)
              </label>
              <input
                id="quick-emp-doj"
                type={dojFocused || quickDoj ? 'date' : 'text'}
                max={todayIso}
                value={quickDoj}
                placeholder="YYYY-MM-DD"
                onFocus={() => setDojFocused(true)}
                onBlur={() => setDojFocused(false)}
                onChange={(e) => setQuickDoj(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              />
            </div>

            <div>
              <span className="block text-xs font-medium text-slate-700 mb-2">
                Gender
              </span>
              <div className="space-y-2">
                {(['Male', 'Female', 'Other'] as const).map((option) => (
                  <label key={option} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      name="quick-gender"
                      value={option}
                      checked={quickGender === option}
                      onChange={() => setQuickGender(option)}
                      className="text-[#0d6efd] focus:ring-blue-500"
                    />
                    <span>{option}</span>
                  </label>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor="quick-emp-salary" className="block text-xs font-medium text-slate-700 mb-1.5">
                Basic Salary (Bsalary)
              </label>
              <div className="flex rounded-md border border-slate-300 overflow-hidden focus-within:ring-2 focus-within:ring-blue-500 focus-within:border-blue-500">
                <input
                  id="quick-emp-salary"
                  type="number"
                  min="1"
                  step="0.01"
                  value={quickSalary}
                  onChange={(e) => setQuickSalary(e.target.value)}
                  placeholder={salaryCurrency === 'INR' ? 'e.g., 52000' : 'e.g., 1200'}
                  className="flex-1 min-w-0 px-3 py-2 text-sm bg-white border-0 font-mono tabular-nums focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSalaryCurrency('INR')}
                  className={`px-2.5 border-l border-slate-300 text-xs font-medium whitespace-nowrap transition-colors ${
                    salaryCurrency === 'INR'
                      ? 'bg-slate-200 text-slate-900 font-semibold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  INR / ₹
                </button>
                <button
                  type="button"
                  onClick={() => setSalaryCurrency('USD')}
                  className={`px-2.5 border-l border-slate-300 text-xs font-medium whitespace-nowrap transition-colors ${
                    salaryCurrency === 'USD'
                      ? 'bg-slate-200 text-slate-900 font-semibold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  $
                </button>
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2.5">
              <button
                type="submit"
                disabled={quickSaving}
                className="px-4 py-2 text-sm font-medium text-white bg-[#0d6efd] hover:bg-blue-700 rounded-md transition-colors disabled:opacity-60 whitespace-nowrap"
              >
                {quickSaving ? 'Saving...' : 'Save Employee'}
              </button>
              <button
                type="button"
                onClick={handleQuickReset}
                disabled={quickSaving}
                className="px-4 py-2 text-sm font-medium text-[#0d6efd] bg-[#e7f1ff] hover:bg-blue-100 border border-blue-200 rounded-md transition-colors whitespace-nowrap"
              >
                Reset
              </button>
            </div>
          </div>
        </form>

        {/* Right Column: Clean Search Bar Card + Manage Employees Table Card */}
        <div className="lg:col-span-8 space-y-4 min-w-0">
          {/* Search & Query Card */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm p-3.5 space-y-3">
            <form onSubmit={handleSearchSubmit} className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  setSearchInput(e.target.value);
                  if (e.target.value === '') {
                    setAppliedSearch('');
                    onExternalSearchSync?.('');
                    setPage(1);
                  }
                }}
                placeholder="Search by Name, Empno, or Role..."
                aria-label="Search employees"
                className="flex-1 min-w-[180px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <button
                type="submit"
                className="px-4 py-2 text-xs font-medium text-white bg-[#0d6efd] hover:bg-blue-700 rounded-md transition-colors whitespace-nowrap"
              >
                Search
              </button>

              <button
                type="button"
                onClick={handleClearAll}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap"
              >
                Clear
              </button>

              <button
                type="button"
                onClick={() => setShowReportsBar((v) => !v)}
                className={`inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  showReportsBar
                    ? 'bg-blue-50 text-[#0d6efd] border-blue-200'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <FileSearch className="w-3.5 h-3.5" />
                <span>Reports</span>
              </button>

              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className={`inline-flex items-center gap-1 px-3 py-2 text-xs font-medium rounded-md border transition-colors whitespace-nowrap ${
                  showAdvanced
                    ? 'bg-blue-50 text-[#0d6efd] border-blue-200'
                    : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>Filters</span>
              </button>
            </form>

            {showReportsBar && (
              <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={reportPrefix}
                    onChange={(e) => setReportPrefix(e.target.value)}
                    placeholder="Name prefix (e.g. A)"
                    aria-label="Report name prefix"
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    disabled={reportLoading}
                    onClick={() => handleRunSpecReport('prefix')}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#435d7d] hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    Prefix
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={reportYears}
                    onChange={(e) => setReportYears(e.target.value)}
                    placeholder="Min exp (years)"
                    aria-label="Report minimum experience years"
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    disabled={reportLoading}
                    onClick={() => handleRunSpecReport('experience')}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#435d7d] hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    Exp
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    min="0"
                    step="5000"
                    value={reportMinSalary}
                    onChange={(e) => setReportMinSalary(e.target.value)}
                    placeholder="Min salary (₹)"
                    aria-label="Report minimum salary"
                    className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-md tabular-nums focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                  <button
                    type="button"
                    disabled={reportLoading}
                    onClick={() => handleRunSpecReport('salary')}
                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#435d7d] hover:bg-slate-700 rounded-md transition-colors whitespace-nowrap disabled:opacity-50"
                  >
                    Salary
                  </button>
                </div>
              </div>
            )}

            {showAdvanced && (
              <div className="pt-3 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Department</label>
                  <select
                    value={department}
                    onChange={(e) => {
                      setDepartment(e.target.value);
                      setActiveSpecReport(null);
                      setPage(1);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="all">All</option>
                    {departments.map((d) => (
                      <option key={d.id} value={String(d.id)}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => {
                      setStatus(e.target.value);
                      setPage(1);
                    }}
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                  >
                    <option value="all">All</option>
                    <option value="Active">Active</option>
                    <option value="On Leave">On Leave</option>
                    <option value="Probation">Probation</option>
                    <option value="Inactive">Inactive</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Min ₹</label>
                  <input
                    type="number"
                    value={minSalary}
                    onChange={(e) => {
                      setMinSalary(e.target.value);
                      setPage(1);
                    }}
                    placeholder="50000"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Max ₹</label>
                  <input
                    type="number"
                    value={maxSalary}
                    onChange={(e) => {
                      setMaxSalary(e.target.value);
                      setPage(1);
                    }}
                    placeholder="2000000"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Min Exp</label>
                  <input
                    type="number"
                    min="0"
                    value={minExp}
                    onChange={(e) => {
                      setMinExp(e.target.value);
                      setPage(1);
                    }}
                    placeholder="0"
                    className="w-full px-2.5 py-1.5 text-xs border border-slate-300 rounded-md tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1">Joined From</label>
                  <input
                    type="date"
                    value={joinedFrom}
                    onChange={(e) => {
                      setJoinedFrom(e.target.value);
                      setPage(1);
                    }}
                    className="w-full px-2 py-1.5 text-xs border border-slate-300 rounded-md tabular-nums"
                  />
                </div>
              </div>
            )}

            {activeSpecReport && (
              <div className="bg-blue-50 border border-blue-200 rounded-md px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs text-blue-900">
                  <span className="font-semibold">Report Results:</span> {activeSpecReport.label} —{' '}
                  <strong className="tabular-nums">{activeSpecReport.rows.length}</strong> employee(s)
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSpecReport(null)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-800 bg-white border border-blue-300 rounded hover:bg-blue-100"
                >
                  <X className="w-3 h-3" />
                  <span>Clear Report</span>
                </button>
              </div>
            )}
          </div>

          {/* Manage Employees Table Card (#435d7d Header + Red Delete + Green Add New Employee) */}
          <div className="bg-white border border-slate-200 rounded-lg shadow-sm overflow-hidden">
            <div className="bg-[#435d7d] text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-display tracking-tight text-white">
                Manage <strong className="font-bold">Employees</strong>
              </h2>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={selectedIds.length === 0}
                  onClick={() => setBulkConfirmOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#d9534f] hover:bg-[#c9302c] rounded transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
                >
                  <MinusCircle className="w-3.5 h-3.5" />
                  <span>{selectedIds.length > 0 ? `Delete (${selectedIds.length})` : 'Delete'}</span>
                </button>
                <button
                  type="button"
                  onClick={onAddEmployee}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-[#5cb85c] hover:bg-[#449d44] rounded transition-colors whitespace-nowrap"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Add New Employee</span>
                </button>
              </div>
            </div>

            {error ? (
              <div className="p-8 text-center text-sm text-rose-700">{error}</div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-white border-b-2 border-slate-200 text-xs font-bold text-slate-700">
                        <th className="py-3 px-4 w-10">
                          <input
                            type="checkbox"
                            checked={allVisibleSelected}
                            onChange={toggleSelectAll}
                            aria-label="Select all visible employees"
                            className="rounded border-slate-300 text-[#0d6efd] focus:ring-blue-500"
                          />
                        </th>
                        <th className="py-3 px-3 whitespace-nowrap">Empno</th>
                        <th className="py-3 px-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleSort('full_name')}
                            className="inline-flex items-center gap-1 hover:text-slate-900 font-bold"
                          >
                            <span>EmpName</span>
                            <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          </button>
                        </th>
                        <th className="py-3 px-3 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleSort('joining_date')}
                            className="inline-flex items-center gap-1 hover:text-slate-900 font-bold"
                          >
                            <span>DoJ</span>
                            <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          </button>
                        </th>
                        <th className="py-3 px-3 whitespace-nowrap">Gender</th>
                        <th className="py-3 px-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => handleSort('salary')}
                            className="inline-flex items-center gap-1 hover:text-slate-900 font-bold"
                          >
                            <span>Basic Salary</span>
                            <ArrowUpDown className="w-3 h-3 text-slate-400" />
                          </button>
                        </th>
                        <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                      </tr>
                    </thead>

                    <tbody className="divide-y divide-slate-200 text-sm text-slate-700">
                      {activeSpecReport ? (
                        activeSpecReport.rows.length === 0 ? (
                          <tr>
                            <td colSpan={7} className="py-12 px-6 text-center">
                              <p className="text-sm font-medium text-slate-900">No employees matched this report</p>
                              <button
                                type="button"
                                onClick={() => setActiveSpecReport(null)}
                                className="mt-3 px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                              >
                                Clear Report
                              </button>
                            </td>
                          </tr>
                        ) : (
                          activeSpecReport.rows.map((dto) => (
                            <tr key={dto.empNo} className="hover:bg-slate-50 transition-colors">
                              <td className="py-3 px-4">
                                <input
                                  type="checkbox"
                                  checked={selectedIds.includes(dto.empNo)}
                                  onChange={() => toggleSelectRow(dto.empNo)}
                                  aria-label={`Select ${dto.empName}`}
                                  className="rounded border-slate-300 text-[#0d6efd] focus:ring-blue-500"
                                />
                              </td>
                              <td className="py-3 px-3 text-slate-600 whitespace-nowrap tabular-nums">
                                {formatNumericEmpNo(dto.employeeCode, dto.empNo)}
                              </td>
                              <td className="py-3 px-3 whitespace-nowrap">
                                <button
                                  type="button"
                                  onClick={() => onViewEmployee(dto.empNo)}
                                  className="font-medium text-slate-800 hover:text-[#0d6efd] hover:underline text-left"
                                >
                                  {dto.empName}
                                </button>
                              </td>
                              <td className="py-3 px-3 text-slate-600 whitespace-nowrap tabular-nums">
                                {dto.doj}
                              </td>
                              <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{dto.gender}</td>
                              <td className="py-3 px-3 text-right font-mono text-slate-900 whitespace-nowrap tabular-nums">
                                {formatTableSalary(dto.bsalary)}
                              </td>
                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => handleEditById(dto.empNo)}
                                    title="Edit Employee"
                                    className="w-7 h-7 inline-flex items-center justify-center text-white bg-[#0d6efd] hover:bg-blue-700 rounded transition-colors"
                                    aria-label={`Edit ${dto.empName}`}
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteById(dto.empNo)}
                                    title="Delete Employee"
                                    className="w-7 h-7 inline-flex items-center justify-center text-white bg-[#2c3e50] hover:bg-[#d9534f] rounded transition-colors"
                                    aria-label={`Delete ${dto.empName}`}
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          ))
                        )
                      ) : loading && employees.length === 0 ? (
                        Array.from({ length: 5 }).map((_, idx) => (
                          <tr key={idx}>
                            <td colSpan={7} className="py-3.5 px-4">
                              <div className="h-5 bg-slate-100 rounded animate-pulse" />
                            </td>
                          </tr>
                        ))
                      ) : employees.length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-12 px-6 text-center">
                            <p className="text-sm font-medium text-slate-900">No employees found</p>
                            <p className="text-xs text-slate-500 mt-1">
                              Try adjusting your search keywords or add a new employee on the left.
                            </p>
                            <button
                              type="button"
                              onClick={handleClearAll}
                              className="mt-3 px-4 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-50"
                            >
                              Clear Filters
                            </button>
                          </td>
                        </tr>
                      ) : (
                        employees.map((emp) => (
                          <tr key={emp.id} className="hover:bg-slate-50 transition-colors">
                            <td className="py-3 px-4">
                              <input
                                type="checkbox"
                                checked={selectedIds.includes(emp.id)}
                                onChange={() => toggleSelectRow(emp.id)}
                                aria-label={`Select ${emp.full_name}`}
                                className="rounded border-slate-300 text-[#0d6efd] focus:ring-blue-500"
                              />
                            </td>
                            <td className="py-3 px-3 text-slate-600 whitespace-nowrap tabular-nums">
                              {formatNumericEmpNo(emp.employee_code, emp.id)}
                            </td>
                            <td className="py-3 px-3 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => onViewEmployee(emp.id)}
                                className="font-medium text-slate-800 hover:text-[#0d6efd] hover:underline text-left"
                              >
                                {emp.full_name}
                              </button>
                            </td>
                            <td className="py-3 px-3 text-slate-600 whitespace-nowrap tabular-nums">
                              {emp.joining_date}
                            </td>
                            <td className="py-3 px-3 text-slate-700 whitespace-nowrap">{emp.gender}</td>
                            <td className="py-3 px-3 text-right font-mono text-slate-900 whitespace-nowrap tabular-nums">
                              {formatTableSalary(emp.salary)}
                            </td>
                            <td className="py-3 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => onEditEmployee(emp)}
                                  title="Edit Employee"
                                  className="w-7 h-7 inline-flex items-center justify-center text-white bg-[#0d6efd] hover:bg-blue-700 rounded transition-colors"
                                  aria-label={`Edit ${emp.full_name}`}
                                >
                                  <Edit2 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteEmployee(emp)}
                                  title="Delete Employee"
                                  className="w-7 h-7 inline-flex items-center justify-center text-white bg-[#2c3e50] hover:bg-[#d9534f] rounded transition-colors"
                                  aria-label={`Delete ${emp.full_name}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Pagination Footer matching Snapshot ("Showing 5 out of 24 entries" + Previous 1 2 [3] 4 5 Next) */}
                {!activeSpecReport && (
                  <div className="px-5 py-3.5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white text-xs text-slate-500">
                    <div className="tabular-nums">
                      Showing <strong className="font-semibold text-slate-800">{employees.length}</strong> out of{' '}
                      <strong className="font-semibold text-slate-800">{pagination.total}</strong> entries
                    </div>

                    <div className="flex items-center gap-1 flex-wrap">
                      <button
                        type="button"
                        disabled={pagination.page <= 1}
                        onClick={() => setPage((p) => Math.max(1, p - 1))}
                        className="px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-slate-900 disabled:opacity-40"
                      >
                        Previous
                      </button>
                      {pageNumbers.map((num) => (
                        <button
                          key={num}
                          type="button"
                          onClick={() => setPage(num)}
                          className={`min-w-[28px] h-7 px-2 text-xs font-medium rounded transition-colors tabular-nums ${
                            num === pagination.page
                              ? 'bg-[#03a9f4] text-white'
                              : 'text-slate-600 hover:bg-slate-100'
                          }`}
                        >
                          {num}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={pagination.page >= pagination.totalPages}
                        onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                        className="px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-slate-900 disabled:opacity-40"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <ConfirmModal
        open={bulkConfirmOpen}
        title="Delete Selected Employees"
        message={`Are you sure you want to permanently remove ${selectedIds.length} selected employee record(s) from the database?`}
        confirmLabel="Delete Selected"
        loading={bulkDeleting}
        onConfirm={handleConfirmBulkDelete}
        onCancel={() => setBulkConfirmOpen(false)}
      />
    </div>
  );
};
