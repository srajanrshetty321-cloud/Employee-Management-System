import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Building2,
  CalendarPlus,
  Download,
  FileBarChart2,
  PauseCircle,
  Plus,
  RefreshCw,
  Search,
  UserCheck,
  Users,
  Wallet,
} from 'lucide-react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import '../components/ChartsSetup';
import { api } from '../services/api';
import type { DashboardData, NavSection } from '../types';
import { exportEmployeesToCsv, formatCurrency, formatDate, formatDateTime } from '../utils/format';
import { EmployeeAvatar } from '../components/EmployeeAvatar';
import { StatusIndicator } from '../components/StatusIndicator';

interface DashboardPageProps {
  refreshTrigger: number;
  onNavigate: (section: NavSection) => void;
  onViewEmployee: (id: number) => void;
  onAddEmployee: () => void;
  onToast: (type: 'success' | 'error', message: string) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  refreshTrigger,
  onNavigate,
  onViewEmployee,
  onAddEmployee,
  onToast,
}) => {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [lookupCode, setLookupCode] = useState('');
  const [lookupLoading, setLookupLoading] = useState(false);

  const loadDashboard = React.useCallback(async (isManual = false) => {
    if (isManual) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const res = await api.getDashboard();
      setData(res);
      if (isManual) onToast('success', 'Dashboard metrics refreshed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [onToast]);

  useEffect(() => {
    loadDashboard(false);
  }, [loadDashboard, refreshTrigger]);

  const handleLookupEmployee = async (e: React.FormEvent) => {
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

  const handleExportAll = async () => {
    setExporting(true);
    try {
      const res = await api.getEmployees({ export: true });
      exportEmployeesToCsv(res.employees, 'all_employees.csv');
      onToast('success', `Exported ${res.employees.length} employee records to CSV.`);
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Export failed');
    } finally {
      setExporting(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="h-28 bg-white border border-slate-200 rounded-xl animate-pulse" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-80 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white border border-rose-200 rounded-xl p-6 text-sm text-rose-700">
        {error || 'Unable to load dashboard analytics.'}
      </div>
    );
  }

  const { stats, departmentDistribution, salaryDistribution, monthlyHiring, recentEmployees, recentActivity } = data;

  const kpis = [
    { label: 'Total Employees', value: stats.totalEmployees, icon: Users, sub: 'Workforce headcount' },
    { label: 'Active Employees', value: stats.activeEmployees, icon: UserCheck, sub: 'Currently active' },
    { label: 'Departments', value: stats.departments, icon: Building2, sub: 'Operational units' },
    { label: 'Average Salary', value: formatCurrency(stats.averageSalary), icon: Wallet, sub: 'Annual base average' },
    { label: 'New This Month', value: stats.newEmployeesThisMonth, icon: CalendarPlus, sub: 'Recent onboardings' },
    { label: 'On Leave', value: stats.onLeaveEmployees, icon: PauseCircle, sub: 'Approved leave' },
  ];

  const deptChartData = {
    labels: departmentDistribution.map((d) => d.code),
    datasets: [
      {
        label: 'Employees',
        data: departmentDistribution.map((d) => d.count),
        backgroundColor: '#4f46e5',
        borderRadius: 6,
        barThickness: 28,
      },
    ],
  };

  const salaryChartData = {
    labels: salaryDistribution.map((s) => s.bracket),
    datasets: [
      {
        label: 'Employees',
        data: salaryDistribution.map((s) => s.count),
        backgroundColor: '#0f172a',
        borderRadius: 6,
        barThickness: 28,
      },
    ],
  };

  const hiringChartData = {
    labels: monthlyHiring.map((m) => m.label),
    datasets: [
      {
        label: 'New Hires',
        data: monthlyHiring.map((m) => m.count),
        borderColor: '#4f46e5',
        backgroundColor: 'rgba(79, 70, 229, 0.1)',
        fill: true,
        tension: 0.3,
        pointRadius: 4,
        pointBackgroundColor: '#4f46e5',
      },
    ],
  };

  const statusChartData = {
    labels: ['Active', 'On Leave', 'Probation', 'Inactive'],
    datasets: [
      {
        data: [
          stats.activeEmployees,
          stats.onLeaveEmployees,
          stats.probationEmployees,
          stats.inactiveEmployees,
        ],
        backgroundColor: ['#16a34a', '#d97706', '#4f46e5', '#dc2626'],
        borderWidth: 0,
      },
    ],
  };

  const commonBarOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
    },
    scales: {
      x: { grid: { display: false } },
      y: {
        beginAtZero: true,
        ticks: { precision: 0 },
        grid: { color: '#f1f5f9' },
      },
    },
  };

  return (
    <div className="space-y-6">
      {/* Header & Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight">
            Workforce Overview
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            Live employee metrics, department distribution, and recent HR activity.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => loadDashboard(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Dashboard'}</span>
          </button>
          <button
            type="button"
            onClick={onAddEmployee}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Employee</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('departments')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <Building2 className="w-3.5 h-3.5" />
            <span>Departments</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigate('reports')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
          >
            <FileBarChart2 className="w-3.5 h-3.5" />
            <span>Run Reports</span>
          </button>
          <button
            type="button"
            onClick={handleExportAll}
            disabled={exporting}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap disabled:opacity-60"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{exporting ? 'Exporting...' : 'Export CSV'}</span>
          </button>
        </div>
      </div>

      {/* Quick Search Employee by Number */}
      <form
        onSubmit={handleLookupEmployee}
        className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center gap-3"
      >
        <div className="text-xs font-medium text-slate-600 whitespace-nowrap">
          Search Employee by Number:
        </div>
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={lookupCode}
            onChange={(e) => setLookupCode(e.target.value)}
            placeholder="Enter employee number (e.g. EMP-1001 or 1001)"
            className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>
        <button
          type="submit"
          disabled={lookupLoading || !lookupCode.trim()}
          className="px-4 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap disabled:opacity-50"
        >
          {lookupLoading ? 'Searching...' : 'Search'}
        </button>
      </form>

      {/* 6 KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        {kpis.map((item) => {
          const Icon = item.icon;
          return (
            <div
              key={item.label}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-slate-500">{item.label}</span>
                <Icon className="w-4 h-4 text-indigo-600 shrink-0" />
              </div>
              <div className="mt-3">
                <div className="text-2xl font-display font-bold text-slate-900 tabular-nums">
                  {item.value}
                </div>
                <div className="text-xs text-slate-400 mt-1">{item.sub}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Primary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900">
                Department Distribution
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Headcount across active departments</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('departments')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              <span>Details</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64">
            <Bar data={deptChartData} options={commonBarOptions} />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900">
                Salary Distribution
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Employees grouped by annual compensation</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('reports')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              <span>Salary Report</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="h-64">
            <Bar data={salaryChartData} options={commonBarOptions} />
          </div>
        </div>
      </div>

      {/* Secondary Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl p-6">
          <div className="mb-4">
            <h2 className="text-base font-display font-semibold text-slate-900">
              Monthly Hiring Trend
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">New employee onboardings over the past 6 months</p>
          </div>
          <div className="h-60">
            <Line
              data={hiringChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                  x: { grid: { display: false } },
                  y: {
                    beginAtZero: true,
                    ticks: { precision: 0 },
                    grid: { color: '#f1f5f9' },
                  },
                },
              }}
            />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6">
          <div className="mb-4">
            <h2 className="text-base font-display font-semibold text-slate-900">
              Employment Status
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">Current workforce availability</p>
          </div>
          <div className="h-60 flex items-center justify-center">
            <Doughnut
              data={statusChartData}
              options={{
                responsive: true,
                maintainAspectRatio: false,
                cutout: '65%',
                plugins: {
                  legend: {
                    position: 'bottom',
                    labels: { boxWidth: 10, padding: 14, font: { size: 12 } },
                  },
                },
              }}
            />
          </div>
        </div>
      </div>

      {/* Recent Additions & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900">
                Recent Employee Additions
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Most recently joined team members</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('employees')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              <span>View Directory</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-6">Employee</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {recentEmployees.map((emp) => (
                  <tr
                    key={emp.id}
                    onClick={() => onViewEmployee(emp.id)}
                    className="hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <td className="py-3 px-6">
                      <div className="flex items-center gap-3">
                        <EmployeeAvatar name={emp.full_name} size="sm" />
                        <div className="min-w-0">
                          <div className="font-medium text-slate-900 truncate">{emp.full_name}</div>
                          <div className="text-xs text-slate-500 truncate">
                            <span className="font-mono">{emp.employee_code}</span>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>{emp.designation}</span>
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 whitespace-nowrap">{emp.department_name}</td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap tabular-nums">
                      {formatDate(emp.joining_date)}
                    </td>
                    <td className="py-3 px-4">
                      <StatusIndicator status={emp.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-display font-semibold text-slate-900">
                Recent Activity
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">Latest system audit trail</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('activity')}
              className="text-xs font-medium text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1"
            >
              <span>All Logs</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-200 flex-1 overflow-y-auto">
            {recentActivity.length === 0 ? (
              <div className="p-6 text-sm text-slate-500 text-center">No activity logged yet.</div>
            ) : (
              recentActivity.map((log) => (
                <div key={log.id} className="px-6 py-3.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span
                      className={`font-medium ${
                        log.action === 'CREATE'
                          ? 'text-emerald-700'
                          : log.action === 'DELETE'
                          ? 'text-rose-700'
                          : log.action === 'UPDATE'
                          ? 'text-indigo-700'
                          : 'text-slate-600'
                      }`}
                    >
                      {log.action} · {log.entity_type}
                    </span>
                    <span className="text-slate-400 tabular-nums">{formatDateTime(log.created_at)}</span>
                  </div>
                  <div className="text-sm font-medium text-slate-900 mt-1">{log.entity_name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{log.details}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
