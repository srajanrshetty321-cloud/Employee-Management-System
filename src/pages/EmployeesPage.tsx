import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Edit2,
  Eye,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Trash2,
  X,
} from 'lucide-react';
import { api } from '../services/api';
import type { Department, Employee, EmployeeDTO, PaginationMeta } from '../types';
import { exportEmployeesToCsv, formatCurrency, formatDate } from '../utils/format';
import { EmployeeAvatar } from '../components/EmployeeAvatar';
import { StatusIndicator } from '../components/StatusIndicator';

interface EmployeesPageProps {
  departments: Department[];
  refreshTrigger: number;
  onRefresh?: () => void;
  onAddEmployee: () => void;
  onEditEmployee: (employee: Employee) => void;
  onViewEmployee: (id: number) => void;
  onDeleteEmployee: (employee: Employee) => void;
  onToast: (type: 'success' | 'error', message: string) => void;
}

export const EmployeesPage: React.FC<EmployeesPageProps> = ({
  departments,
  refreshTrigger,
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
    limit: 10,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Filters & sorting
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('all');
  const [status, setStatus] = useState('all');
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
  const [limit, setLimit] = useState(10);
  const [exporting, setExporting] = useState(false);
  const [lookupCode, setLookupCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);

  // Quick Add New Employee (/api/v1/employees)
  const [quickName, setQuickName] = useState('');
  const [quickDoj, setQuickDoj] = useState(todayIso);
  const [quickGender, setQuickGender] = useState<'Male' | 'Female' | 'Other'>('Male');
  const [quickSalary, setQuickSalary] = useState('');
  const [quickSaving, setQuickSaving] = useState(false);
  const [quickError, setQuickError] = useState('');

  // Quick Spec Reports (/api/v1/employees/reports/*)
  const [reportPrefix, setReportPrefix] = useState('');
  const [reportYears, setReportYears] = useState('');
  const [reportMinSalary, setReportMinSalary] = useState('');
  const [activeSpecReport, setActiveSpecReport] = useState<{
    label: string;
    rows: EmployeeDTO[];
  } | null>(null);
  const [reportLoading, setReportLoading] = useState(false);

  const handleQuickReset = () => {
    setQuickName('');
    setQuickDoj(todayIso);
    setQuickGender('Male');
    setQuickSalary('');
    setQuickError('');
  };

  const handleQuickSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setQuickError('');

    const trimmedName = quickName.trim();
    const numericSalary = Number(quickSalary);

    if (!trimmedName || trimmedName.length < 2) {
      setQuickError('Employee Name (EmpName) is required (minimum 2 characters).');
      return;
    }
    if (!quickDoj) {
      setQuickError('Date of Joining (DoJ) is required.');
      return;
    }
    if (quickDoj > todayIso) {
      setQuickError('Date of Joining (DoJ) cannot be in the future.');
      return;
    }
    if (!Number.isFinite(numericSalary) || numericSalary <= 0) {
      setQuickError('Basic Salary (Bsalary) must be greater than ₹0.');
      return;
    }

    setQuickSaving(true);
    try {
      const created = await api.createEmployeeV1({
        empName: trimmedName,
        doj: quickDoj,
        gender: quickGender,
        bsalary: numericSalary,
      });
      onToast('success', `Saved ${created.empName} (${created.employeeCode}).`);
      handleQuickReset();
      setActiveSpecReport(null);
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
        setActiveSpecReport({
          label: `Name Prefix "${letter}" (/api/v1/employees/reports/prefix?letter=${encodeURIComponent(letter)})`,
          rows,
        });
      } else if (type === 'experience') {
        const years = Number(reportYears);
        if (reportYears.trim() === '' || !Number.isFinite(years) || years < 0) {
          onToast('error', 'Enter a non-negative number of years for the Experience report.');
          return;
        }
        const rows = await api.getReportExperienceV1(years);
        setActiveSpecReport({
          label: `Minimum ${years} yr(s) Experience (/api/v1/employees/reports/experience?years=${years})`,
          rows,
        });
      } else {
        const minSal = Number(reportMinSalary);
        if (reportMinSalary.trim() === '' || !Number.isFinite(minSal) || minSal < 0) {
          onToast('error', 'Enter a valid minimum salary in ₹ for the Salary report.');
          return;
        }
        const rows = await api.getReportSalaryV1(minSal);
        setActiveSpecReport({
          label: `Salary ≥ ${formatCurrency(minSal)} (/api/v1/employees/reports/salary?minSalary=${minSal})`,
          rows,
        });
      }
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to run report');
    } finally {
      setReportLoading(false);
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

  const handleLookupByNumber = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = lookupCode.trim();
    if (!code) return;
    setLookupLoading(true);
    try {
      const res = await api.getEmployeeByCode(code);
      onViewEmployee(res.employee.id);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Employee not found');
    } finally {
      setLookupLoading(false);
    }
  };

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await api.getEmployees({
        search,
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load employees');
    } finally {
      setLoading(false);
    }
  }, [
    search,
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
    }, 150);
    return () => clearTimeout(timer);
  }, [fetchEmployees, refreshTrigger]);

  const handleSort = (column: string) => {
    if (sortBy === column) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(column);
      setSortOrder(column === 'full_name' ? 'asc' : 'desc');
    }
    setPage(1);
  };

  const handleClearFilters = () => {
    setSearch('');
    setDepartment('all');
    setStatus('all');
    setMinSalary('');
    setMaxSalary('');
    setMinExp('');
    setMaxExp('');
    setJoinedFrom('');
    setJoinedTo('');
    setSortBy('joining_date');
    setSortOrder('desc');
    setPage(1);
  };

  const handleExportCsv = async () => {
    setExporting(true);
    try {
      const res = await api.getEmployees({
        search,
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

  const hasActiveFilters =
    search !== '' ||
    department !== 'all' ||
    status !== 'all' ||
    minSalary !== '' ||
    maxSalary !== '' ||
    minExp !== '' ||
    maxExp !== '' ||
    joinedFrom !== '' ||
    joinedTo !== '';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight">
            Employee Directory
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Manage employee profiles, filter workforce records, and export reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              fetchEmployees();
              onToast('success', 'Employee list refreshed.');
            }}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh Employees</span>
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={exporting}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <Download className="w-4 h-4" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
          <button
            type="button"
            onClick={onAddEmployee}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Add Employee</span>
          </button>
        </div>
      </div>

      {/* Add New Employee Quick Form (Page 9 Specification Layout) */}
      <form
        onSubmit={handleQuickSave}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
          <div>
            <h2 className="text-base font-display font-semibold text-slate-900">
              Add New Employee
            </h2>
            <p className="text-xs text-slate-500">
              Quick entry using Employee Name, Date of Joining, Gender, and Basic Salary (₹).
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">POST /api/v1/employees</span>
        </div>

        {quickError && (
          <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700">
            {quickError}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
          <div>
            <label htmlFor="quick-emp-name" className="block text-xs font-medium text-slate-700 mb-1.5">
              Employee Name (EmpName) <span className="text-rose-500">*</span>
            </label>
            <input
              id="quick-emp-name"
              type="text"
              value={quickName}
              onChange={(e) => setQuickName(e.target.value)}
              placeholder="e.g., John Doe"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label htmlFor="quick-emp-doj" className="block text-xs font-medium text-slate-700 mb-1.5">
              Date of Joining (DoJ) <span className="text-rose-500">*</span>
            </label>
            <input
              id="quick-emp-doj"
              type="date"
              max={todayIso}
              value={quickDoj}
              onChange={(e) => setQuickDoj(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-slate-700 mb-1.5">
              Gender <span className="text-rose-500">*</span>
            </span>
            <div className="flex items-center gap-4 h-[38px] px-3 border border-slate-300 rounded-lg bg-white">
              {(['Male', 'Female', 'Other'] as const).map((option) => (
                <label key={option} className="inline-flex items-center gap-1.5 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="radio"
                    name="quick-gender"
                    value={option}
                    checked={quickGender === option}
                    onChange={() => setQuickGender(option)}
                    className="text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>{option}</span>
                </label>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="quick-emp-salary" className="block text-xs font-medium text-slate-700 mb-1.5">
              Basic Salary (₹) <span className="text-rose-500">*</span>
            </label>
            <input
              id="quick-emp-salary"
              type="number"
              min="1"
              step="0.01"
              value={quickSalary}
              onChange={(e) => setQuickSalary(e.target.value)}
              placeholder="e.g., 550000"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg font-mono tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button
            type="button"
            onClick={handleQuickReset}
            disabled={quickSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
          <button
            type="submit"
            disabled={quickSaving}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-60"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{quickSaving ? 'Saving...' : 'Save Employee'}</span>
          </button>
        </div>
      </form>

      {/* Quick Employee Number Lookup & Spec Reports */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <form
          onSubmit={handleLookupByNumber}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-4 flex flex-col justify-between gap-3"
        >
          <div className="text-xs font-medium text-slate-700">
            Search Employee by Number (EmpNo)
          </div>
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={lookupCode}
              onChange={(e) => setLookupCode(e.target.value)}
              placeholder="e.g. EMP-1001 or 1"
              className="flex-1 min-w-0 px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={lookupLoading || !lookupCode.trim()}
              className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
            >
              {lookupLoading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-slate-700">
              Quick Reports (/api/v1/employees/reports/*)
            </span>
            {activeSpecReport && (
              <button
                type="button"
                onClick={() => setActiveSpecReport(null)}
                className="inline-flex items-center gap-1 text-xs font-medium text-rose-600 hover:text-rose-700"
              >
                <X className="w-3.5 h-3.5" />
                <span>Clear Report</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={reportPrefix}
                onChange={(e) => setReportPrefix(e.target.value)}
                placeholder="Prefix (?letter=A)"
                aria-label="Report name prefix"
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                disabled={reportLoading}
                onClick={() => handleRunSpecReport('prefix')}
                className="px-2.5 py-1.5 text-xs font-medium text-white bg-slate-800 hover:bg-slate-900 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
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
                placeholder="Exp (?years=5)"
                aria-label="Report minimum experience years"
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                disabled={reportLoading}
                onClick={() => handleRunSpecReport('experience')}
                className="px-2.5 py-1.5 text-xs font-medium text-white bg-slate-800 hover:bg-slate-900 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
              >
                Exp
              </button>
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="number"
                min="0"
                step="50000"
                value={reportMinSalary}
                onChange={(e) => setReportMinSalary(e.target.value)}
                placeholder="Min ₹ (?minSalary=)"
                aria-label="Report minimum salary"
                className="flex-1 min-w-0 px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg tabular-nums focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="button"
                disabled={reportLoading}
                onClick={() => handleRunSpecReport('salary')}
                className="px-2.5 py-1.5 text-xs font-medium text-white bg-slate-800 hover:bg-slate-900 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
              >
                Salary
              </button>
            </div>
          </div>
        </div>
      </div>

      {activeSpecReport && (
        <div className="bg-indigo-50 border border-indigo-200 rounded-xl px-4 py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div className="text-xs text-indigo-900">
            <span className="font-semibold">Spec Report Active:</span> {activeSpecReport.label} —{' '}
            <strong className="tabular-nums">{activeSpecReport.rows.length}</strong> employee(s) matched.
          </div>
          <button
            type="button"
            onClick={() => setActiveSpecReport(null)}
            className="px-3 py-1 text-xs font-medium text-indigo-800 bg-white border border-indigo-300 rounded-lg hover:bg-indigo-100 self-start sm:self-auto"
          >
            Back to Full Directory
          </button>
        </div>
      )}

      {/* Search & Filter Controls */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search by name, ID, email, or designation..."
              className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={department}
              onChange={(e) => {
                setDepartment(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by department"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={String(d.id)}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(1);
              }}
              aria-label="Filter by status"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="all">All Statuses</option>
              <option value="Active">Active</option>
              <option value="On Leave">On Leave</option>
              <option value="Probation">Probation</option>
              <option value="Inactive">Inactive</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className={`flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border transition-colors whitespace-nowrap ${
                showAdvanced
                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                  : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
              }`}
            >
              <SlidersHorizontal className="w-4 h-4" />
              <span>Filters</span>
            </button>

            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                title="Reset all filters"
                className="p-2 text-slate-600 hover:text-slate-900 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
                aria-label="Clear filters"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Advanced Filters */}
        {showAdvanced && (
          <div className="pt-3 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Min Salary (₹)</label>
              <input
                type="number"
                value={minSalary}
                onChange={(e) => {
                  setMinSalary(e.target.value);
                  setPage(1);
                }}
                placeholder="e.g. 600000"
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Max Salary (₹)</label>
              <input
                type="number"
                value={maxSalary}
                onChange={(e) => {
                  setMaxSalary(e.target.value);
                  setPage(1);
                }}
                placeholder="e.g. 2000000"
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Min Exp (Yrs)</label>
              <input
                type="number"
                min="0"
                value={minExp}
                onChange={(e) => {
                  setMinExp(e.target.value);
                  setPage(1);
                }}
                placeholder="0"
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Max Exp (Yrs)</label>
              <input
                type="number"
                min="0"
                value={maxExp}
                onChange={(e) => {
                  setMaxExp(e.target.value);
                  setPage(1);
                }}
                placeholder="20"
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums"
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
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">Joined To</label>
              <input
                type="date"
                value={joinedTo}
                onChange={(e) => {
                  setJoinedTo(e.target.value);
                  setPage(1);
                }}
                className="w-full px-3 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums"
              />
            </div>
          </div>
        )}
      </div>

      {/* Manage Employees Data Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
          <h2 className="text-sm font-display font-semibold text-slate-900">
            Manage Employees
          </h2>
          <span className="text-xs text-slate-500 tabular-nums">
            {activeSpecReport ? `${activeSpecReport.rows.length} report record(s)` : `${pagination.total} total record(s)`}
          </span>
        </div>
        {error ? (
          <div className="p-8 text-center text-sm text-rose-700">{error}</div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-800 border-b border-slate-700 text-xs font-medium text-slate-100">
                    <th className="py-3 px-4 whitespace-nowrap">Empno</th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSort('full_name')}
                        className="inline-flex items-center gap-1 text-slate-100 hover:text-white font-medium"
                      >
                        <span>EmpName</span>
                        <ArrowUpDown className="w-3.5 h-3.5" />
                      </button>
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSort('joining_date')}
                        className="inline-flex items-center gap-1 text-slate-100 hover:text-white font-medium"
                      >
                        <span>DoJ</span>
                        <ArrowUpDown className="w-3.5 h-3.5" />
                      </button>
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">Gender</th>
                    <th className="py-3 px-4 whitespace-nowrap">Department</th>
                    <th className="py-3 px-4 whitespace-nowrap">Designation</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => handleSort('salary')}
                        className="inline-flex items-center gap-1 text-slate-100 hover:text-white font-medium"
                      >
                        <span>Basic Salary</span>
                        <ArrowUpDown className="w-3.5 h-3.5" />
                      </button>
                    </th>
                    <th className="py-3 px-4 whitespace-nowrap">Status</th>
                    <th className="py-3 px-4 text-right whitespace-nowrap">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {activeSpecReport ? (
                    activeSpecReport.rows.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 px-6 text-center">
                          <p className="text-sm font-medium text-slate-900">No employees matched this report</p>
                          <div className="mt-4">
                            <button
                              type="button"
                              onClick={() => setActiveSpecReport(null)}
                              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                            >
                              Clear Report
                            </button>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      activeSpecReport.rows.map((dto) => (
                        <tr key={dto.empNo} className="hover:bg-slate-50/80 transition-colors">
                          <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                            {dto.employeeCode}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => onViewEmployee(dto.empNo)}
                              className="flex items-center gap-2.5 text-left group"
                            >
                              <EmployeeAvatar name={dto.empName} size="sm" />
                              <div>
                                <div className="font-medium text-slate-900 group-hover:text-indigo-600 transition-colors">
                                  {dto.empName}
                                </div>
                                <div className="text-xs text-slate-500">{dto.email}</div>
                              </div>
                            </button>
                          </td>
                          <td className="py-3 px-4 text-slate-600 whitespace-nowrap tabular-nums">
                            {formatDate(dto.doj)}
                          </td>
                          <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{dto.gender}</td>
                          <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{dto.departmentName}</td>
                          <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{dto.designation}</td>
                          <td className="py-3 px-4 text-right font-mono text-slate-900 whitespace-nowrap tabular-nums">
                            {formatCurrency(dto.bsalary)}
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <StatusIndicator status={dto.status} />
                          </td>
                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => onViewEmployee(dto.empNo)}
                                title="View Details"
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>View</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleEditById(dto.empNo)}
                                title="Edit Employee"
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-800 bg-amber-100 hover:bg-amber-200 rounded-md transition-colors"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                                <span>Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteById(dto.empNo)}
                                title="Delete Employee"
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-md transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )
                  ) : loading && employees.length === 0 ? (
                    Array.from({ length: 6 }).map((_, idx) => (
                      <tr key={idx}>
                        <td colSpan={9} className="py-4 px-4">
                          <div className="h-5 bg-slate-100 rounded animate-pulse" />
                        </td>
                      </tr>
                    ))
                  ) : employees.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 px-6 text-center">
                        <p className="text-sm font-medium text-slate-900">No employees found</p>
                        <p className="text-xs text-slate-500 mt-1">
                          {hasActiveFilters
                            ? 'Try adjusting your search keywords or active filters.'
                            : 'Get started by adding your first employee record.'}
                        </p>
                        <div className="mt-4">
                          {hasActiveFilters ? (
                            <button
                              type="button"
                              onClick={handleClearFilters}
                              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50"
                            >
                              Reset Filters
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={onAddEmployee}
                              className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700"
                            >
                              Add Employee
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ) : (
                    employees.map((emp) => (
                      <tr key={emp.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                          {emp.employee_code}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => onViewEmployee(emp.id)}
                            className="flex items-center gap-2.5 text-left group"
                          >
                            <EmployeeAvatar name={emp.full_name} size="sm" />
                            <div>
                              <div className="font-medium text-slate-900 group-hover:text-indigo-600 transition-colors">
                                {emp.full_name}
                              </div>
                              <div className="text-xs text-slate-500">{emp.email}</div>
                            </div>
                          </button>
                        </td>
                        <td className="py-3 px-4 text-slate-600 whitespace-nowrap tabular-nums">
                          {formatDate(emp.joining_date)}
                        </td>
                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{emp.gender}</td>
                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{emp.department_name}</td>
                        <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{emp.designation}</td>
                        <td className="py-3 px-4 text-right font-mono text-slate-900 whitespace-nowrap tabular-nums">
                          {formatCurrency(emp.salary)}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <StatusIndicator status={emp.status} />
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewEmployee(emp.id)}
                              title="View Details"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                              aria-label={`View ${emp.full_name}`}
                            >
                              <Eye className="w-3.5 h-3.5" />
                              <span>View</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onEditEmployee(emp)}
                              title="Edit Employee"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-800 bg-amber-100 hover:bg-amber-200 rounded-md transition-colors"
                              aria-label={`Edit ${emp.full_name}`}
                            >
                              <Edit2 className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => onDeleteEmployee(emp)}
                              title="Delete Employee"
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-white bg-rose-600 hover:bg-rose-700 rounded-md transition-colors"
                              aria-label={`Delete ${emp.full_name}`}
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            {!activeSpecReport && (
              <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="tabular-nums">
                    Showing{' '}
                    <strong className="font-medium text-slate-900">
                      {pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1}
                    </strong>
                    {' – '}
                    <strong className="font-medium text-slate-900">
                      {Math.min(pagination.page * pagination.limit, pagination.total)}
                    </strong>{' '}
                    of <strong className="font-medium text-slate-900">{pagination.total}</strong> employees
                  </span>
                  <select
                    value={limit}
                    onChange={(e) => {
                      setLimit(Number(e.target.value));
                      setPage(1);
                    }}
                    aria-label="Rows per page"
                    className="px-2 py-1 text-xs border border-slate-300 rounded-md bg-white text-slate-700"
                  >
                    <option value={10}>10 / page</option>
                    <option value={20}>20 / page</option>
                    <option value={50}>50 / page</option>
                  </select>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={pagination.page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <span className="px-3 text-xs text-slate-600 tabular-nums">
                    Page {pagination.page} of {pagination.totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={pagination.page >= pagination.totalPages}
                    onClick={() => setPage((p) => Math.min(pagination.totalPages, p + 1))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 disabled:opacity-40"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
