import React, { useEffect, useState } from 'react';
import { Download, Search } from 'lucide-react';
import { Bar, Doughnut } from 'react-chartjs-2';
import '../components/ChartsSetup';
import { api } from '../services/api';
import type { Department, Employee } from '../types';
import { exportEmployeesToCsv, formatCurrency, formatDate } from '../utils/format';
import { EmployeeAvatar } from '../components/EmployeeAvatar';
import { StatusIndicator } from '../components/StatusIndicator';

type ReportTab = 'department' | 'salary' | 'experience' | 'prefix' | 'joining' | 'status';

interface ReportsPageProps {
  departments: Department[];
  refreshTrigger: number;
  onViewEmployee: (id: number) => void;
  onToast: (type: 'success' | 'error', message: string) => void;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');

export const ReportsPage: React.FC<ReportsPageProps> = ({
  departments,
  refreshTrigger,
  onViewEmployee,
  onToast,
}) => {
  const [activeTab, setActiveTab] = useState<ReportTab>('department');
  const [loading, setLoading] = useState(false);

  // Department report state
  const [selectedDeptId, setSelectedDeptId] = useState<string>('all');
  const [deptSummary, setDeptSummary] = useState<
    Array<{
      id: number;
      name: string;
      code: string;
      total_employees: number;
      active_count: number;
      average_salary: number;
      total_payroll: number;
      average_experience: number;
    }>
  >([]);
  const [deptEmployees, setDeptEmployees] = useState<Employee[]>([]);

  // Salary report state
  const [salaryThreshold, setSalaryThreshold] = useState<number>(1000000);
  const [salaryComparator, setSalaryComparator] = useState<'above' | 'below'>('above');
  const [salaryStats, setSalaryStats] = useState({ total: 0, average: 0, minimum: 0, maximum: 0, totalPayroll: 0 });
  const [salaryByDept, setSalaryByDept] = useState<Array<{ department_name: string; avg_salary: number }>>([]);
  const [salaryEmployees, setSalaryEmployees] = useState<Employee[]>([]);

  // Experience report state
  const [expBracket, setExpBracket] = useState<string>('all');
  const [minExperience, setMinExperience] = useState<string>('');
  const [expGrouped, setExpGrouped] = useState<Array<{ bracket: string; count: number; avg_salary: number }>>([]);
  const [expEmployees, setExpEmployees] = useState<Employee[]>([]);
  const [reportTick, setReportTick] = useState(0);

  // Prefix report state
  const [prefix, setPrefix] = useState<string>('A');
  const [prefixEmployees, setPrefixEmployees] = useState<Employee[]>([]);
  const [letterCounts, setLetterCounts] = useState<Array<{ letter: string; count: number }>>([]);

  // Joining report state
  const [joinFrom, setJoinFrom] = useState<string>('2022-01-01');
  const [joinTo, setJoinTo] = useState<string>(new Date().toISOString().slice(0, 10));
  const [joinEmployees, setJoinEmployees] = useState<Employee[]>([]);
  const [joinByYear, setJoinByYear] = useState<Array<{ year: string; count: number }>>([]);

  // Status report state
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [statusBreakdown, setStatusBreakdown] = useState<Array<{ status: string; count: number; avg_salary: number }>>([]);
  const [statusEmployees, setStatusEmployees] = useState<Employee[]>([]);

  useEffect(() => {
    let active = true;
    setLoading(true);

    const load = async () => {
      try {
        if (activeTab === 'department') {
          const idNum = selectedDeptId !== 'all' ? Number(selectedDeptId) : undefined;
          const res = await api.getDepartmentReport(idNum);
          if (!active) return;
          setDeptSummary(res.summary);
          setDeptEmployees(res.employees);
        } else if (activeTab === 'salary') {
          const res = await api.getSalaryReport(salaryThreshold, salaryComparator);
          if (!active) return;
          setSalaryStats(res.stats);
          setSalaryByDept(res.byDepartment);
          setSalaryEmployees(res.employees);
        } else if (activeTab === 'experience') {
          const res = await api.getExperienceReport(expBracket, minExperience);
          if (!active) return;
          setExpGrouped(res.grouped);
          setExpEmployees(res.employees);
        } else if (activeTab === 'prefix') {
          const res = await api.getPrefixReport(prefix || 'A');
          if (!active) return;
          setPrefixEmployees(res.employees);
          setLetterCounts(res.letterCounts);
        } else if (activeTab === 'joining') {
          const res = await api.getJoiningReport(joinFrom, joinTo);
          if (!active) return;
          setJoinEmployees(res.employees);
          setJoinByYear(res.byYear);
        } else if (activeTab === 'status') {
          const res = await api.getStatusReport(statusFilter);
          if (!active) return;
          setStatusBreakdown(res.breakdown);
          setStatusEmployees(res.employees);
        }
      } catch (err) {
        if (active) {
          onToast('error', err instanceof Error ? err.message : 'Failed to load report');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    const timer = setTimeout(load, 120);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [
    activeTab,
    selectedDeptId,
    salaryThreshold,
    salaryComparator,
    expBracket,
    minExperience,
    prefix,
    joinFrom,
    joinTo,
    statusFilter,
    reportTick,
    refreshTrigger,
    onToast,
  ]);

  const currentEmployees: Employee[] =
    activeTab === 'department'
      ? deptEmployees
      : activeTab === 'salary'
      ? salaryEmployees
      : activeTab === 'experience'
      ? expEmployees
      : activeTab === 'prefix'
      ? prefixEmployees
      : activeTab === 'joining'
      ? joinEmployees
      : statusEmployees;

  const handleExportReport = () => {
    if (currentEmployees.length === 0) {
      onToast('error', 'No records in this report to export.');
      return;
    }
    exportEmployeesToCsv(currentEmployees, `report_${activeTab}.csv`);
    onToast('success', `Exported ${currentEmployees.length} records from ${activeTab} report.`);
  };

  const tabs: Array<{ id: ReportTab; label: string }> = [
    { id: 'department', label: 'Department Report' },
    { id: 'salary', label: 'Salary Report' },
    { id: 'experience', label: 'Experience Report' },
    { id: 'prefix', label: 'Name Prefix' },
    { id: 'joining', label: 'Joining Dates' },
    { id: 'status', label: 'Active & Inactive' },
  ];

  const letterCountMap = new Map(letterCounts.map((l) => [l.letter, l.count]));

  const renderEmployeeTable = (rows: Employee[]) => (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <h3 className="text-sm font-display font-semibold text-slate-900">
          Matching Employees ({rows.length})
        </h3>
        <button
          type="button"
          onClick={handleExportReport}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV</span>
        </button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
              <th className="py-2.5 px-4">ID</th>
              <th className="py-2.5 px-4">Employee</th>
              <th className="py-2.5 px-4">Department</th>
              <th className="py-2.5 px-4">Designation</th>
              <th className="py-2.5 px-4 text-right">Experience</th>
              <th className="py-2.5 px-4 text-right">Salary</th>
              <th className="py-2.5 px-4">Joined</th>
              <th className="py-2.5 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200 text-sm">
            {loading ? (
              <tr>
                <td colSpan={8} className="py-8 text-center text-slate-500">
                  Loading report data...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={8} className="py-10 text-center text-slate-500">
                  No employees match the selected report criteria.
                </td>
              </tr>
            ) : (
              rows.map((emp) => (
                <tr
                  key={emp.id}
                  onClick={() => onViewEmployee(emp.id)}
                  className="hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <td className="py-2.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap">
                    {emp.employee_code}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <div className="flex items-center gap-2.5">
                      <EmployeeAvatar name={emp.full_name} size="sm" />
                      <span className="font-medium text-slate-900">{emp.full_name}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">{emp.department_name}</td>
                  <td className="py-2.5 px-4 text-slate-700 whitespace-nowrap">{emp.designation}</td>
                  <td className="py-2.5 px-4 text-right text-slate-700 tabular-nums whitespace-nowrap">
                    {emp.experience} yrs
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-slate-900 tabular-nums whitespace-nowrap">
                    {formatCurrency(emp.salary)}
                  </td>
                  <td className="py-2.5 px-4 text-slate-600 tabular-nums whitespace-nowrap">
                    {formatDate(emp.joining_date)}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <StatusIndicator status={emp.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight">
          Analytics & Reports
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Interactive workforce queries across departments, compensation, tenure, names, and hiring dates.
        </p>
      </div>

      {/* Report Tabs */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-xl w-fit">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setActiveTab(t.id)}
            className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap ${
              activeTab === t.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* 1. Department Report */}
      {activeTab === 'department' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-display font-semibold text-slate-900">
                  Department Headcount & Payroll Summary
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Select a department to filter the employee table below</p>
              </div>
              <select
                value={selectedDeptId}
                onChange={(e) => setSelectedDeptId(e.target.value)}
                aria-label="Select department"
                className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="all">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={String(d.id)}>
                    {d.name}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div className="h-64">
                <Bar
                  data={{
                    labels: deptSummary.map((d) => d.code),
                    datasets: [
                      {
                        label: 'Employees',
                        data: deptSummary.map((d) => d.total_employees),
                        backgroundColor: '#4f46e5',
                        borderRadius: 6,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
                  }}
                />
              </div>

              <div className="overflow-x-auto border border-slate-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                      <th className="py-2.5 px-3">Department</th>
                      <th className="py-2.5 px-3 text-right">Staff</th>
                      <th className="py-2.5 px-3 text-right">Avg Salary</th>
                      <th className="py-2.5 px-3 text-right">Total Payroll</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {deptSummary.map((d) => (
                      <tr key={d.id} className="hover:bg-slate-50">
                        <td className="py-2.5 px-3 font-medium text-slate-900">{d.name}</td>
                        <td className="py-2.5 px-3 text-right tabular-nums">{d.total_employees}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {formatCurrency(d.average_salary)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {formatCurrency(d.total_payroll)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {renderEmployeeTable(deptEmployees)}
        </div>
      )}

      {/* 2. Salary Report */}
      {activeTab === 'salary' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-base font-display font-semibold text-slate-900">
                  Compensation Threshold Analysis
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Query employees earning above or below a selected annual salary
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center p-1 bg-slate-100 rounded-lg">
                  <button
                    type="button"
                    onClick={() => setSalaryComparator('above')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      salaryComparator === 'above' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Above or Equal
                  </button>
                  <button
                    type="button"
                    onClick={() => setSalaryComparator('below')}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      salaryComparator === 'below' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    Below
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-600 font-medium">
                    {salaryComparator === 'above' ? 'Minimum Salary (₹):' : 'Maximum Salary (₹):'}
                  </label>
                  <input
                    type="number"
                    step="50000"
                    min="0"
                    value={salaryThreshold}
                    onChange={(e) => setSalaryThreshold(Number(e.target.value) || 0)}
                    className="w-36 px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setReportTick((n) => n + 1)}
                    className="px-3.5 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Generate Report
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">Company Average</div>
                <div className="text-lg font-display font-semibold text-slate-900 mt-1 tabular-nums">
                  {formatCurrency(salaryStats.average)}
                </div>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">Minimum Salary</div>
                <div className="text-lg font-display font-semibold text-slate-900 mt-1 tabular-nums">
                  {formatCurrency(salaryStats.minimum)}
                </div>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">Maximum Salary</div>
                <div className="text-lg font-display font-semibold text-slate-900 mt-1 tabular-nums">
                  {formatCurrency(salaryStats.maximum)}
                </div>
              </div>
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-xs text-slate-500">Total Payroll</div>
                <div className="text-lg font-display font-semibold text-slate-900 mt-1 tabular-nums">
                  {formatCurrency(salaryStats.totalPayroll)}
                </div>
              </div>
            </div>

            <div className="h-60">
              <Bar
                data={{
                  labels: salaryByDept.map((d) => d.department_name),
                  datasets: [
                    {
                      label: 'Average Salary (₹)',
                      data: salaryByDept.map((d) => d.avg_salary),
                      backgroundColor: '#0f172a',
                      borderRadius: 6,
                    },
                  ],
                }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false } },
                  scales: { y: { beginAtZero: true } },
                }}
              />
            </div>
          </div>

          {renderEmployeeTable(salaryEmployees)}
        </div>
      )}

      {/* 3. Experience Report */}
      {activeTab === 'experience' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-display font-semibold text-slate-900">
                  Workforce Experience Distribution
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">Filter employees by total years of professional experience</p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-2">
                  <label className="text-xs text-slate-600 font-medium whitespace-nowrap">
                    Minimum Experience (Years):
                  </label>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    step="0.5"
                    value={minExperience}
                    onChange={(e) => {
                      setMinExperience(e.target.value);
                      if (e.target.value !== '') setExpBracket('all');
                    }}
                    placeholder="e.g. 5"
                    className="w-24 px-3 py-1.5 text-sm font-mono border border-slate-300 rounded-lg tabular-nums"
                  />
                  <button
                    type="button"
                    onClick={() => setReportTick((n) => n + 1)}
                    className="px-3.5 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
                  >
                    Generate Report
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                  {[
                    { id: 'all', label: 'All' },
                    { id: '0-2', label: '0-2 Yrs' },
                    { id: '3-5', label: '3-5 Yrs' },
                    { id: '6-10', label: '6-10 Yrs' },
                    { id: '10+', label: '10+ Yrs' },
                  ].map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => {
                        setMinExperience('');
                        setExpBracket(b.id);
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                        minExperience === '' && expBracket === b.id
                          ? 'bg-white text-slate-900 shadow-sm'
                          : 'text-slate-600'
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div className="h-60">
                <Bar
                  data={{
                    labels: expGrouped.map((g) => g.bracket),
                    datasets: [
                      {
                        label: 'Employees',
                        data: expGrouped.map((g) => g.count),
                        backgroundColor: '#4f46e5',
                        borderRadius: 6,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {expGrouped.map((g) => (
                  <div key={g.bracket} className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                    <div className="text-xs font-medium text-slate-500">{g.bracket}</div>
                    <div className="text-xl font-display font-bold text-slate-900 mt-1 tabular-nums">
                      {g.count} staff
                    </div>
                    <div className="text-xs text-slate-500 mt-1 tabular-nums">
                      Avg Salary: {formatCurrency(g.avg_salary)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {renderEmployeeTable(expEmployees)}
        </div>
      )}

      {/* 4. Name Prefix Report */}
      {activeTab === 'prefix' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-display font-semibold text-slate-900">
                  Name Prefix & Initial Letter Directory
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Select an initial letter or type a custom name prefix
                </p>
              </div>

              <div className="flex items-center gap-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-56">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={prefix}
                    onChange={(e) => setPrefix(e.target.value)}
                    placeholder="Enter starting letters"
                    className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setReportTick((n) => n + 1)}
                  className="px-3.5 py-2 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  Generate Report
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ALPHABET.map((letter) => {
                const count = letterCountMap.get(letter) || 0;
                const isSelected = prefix.toUpperCase() === letter;
                return (
                  <button
                    key={letter}
                    type="button"
                    onClick={() => setPrefix(letter)}
                    className={`w-9 h-9 rounded-lg text-xs font-medium border transition-colors flex flex-col items-center justify-center ${
                      isSelected
                        ? 'bg-indigo-600 text-white border-indigo-600'
                        : count > 0
                        ? 'bg-white text-slate-800 border-slate-200 hover:border-indigo-300'
                        : 'bg-slate-50 text-slate-400 border-slate-200'
                    }`}
                  >
                    <span>{letter}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {renderEmployeeTable(prefixEmployees)}
        </div>
      )}

      {/* 5. Joining Date Range Report */}
      {activeTab === 'joining' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <h2 className="text-base font-display font-semibold text-slate-900">
                  Employee Joining Date Report
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Analyze employees hired within a custom date window
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div>
                  <label className="block text-xs text-slate-500 mb-1">From Date</label>
                  <input
                    type="date"
                    value={joinFrom}
                    onChange={(e) => setJoinFrom(e.target.value)}
                    className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 mb-1">To Date</label>
                  <input
                    type="date"
                    value={joinTo}
                    onChange={(e) => setJoinTo(e.target.value)}
                    className="px-3 py-1.5 text-sm border border-slate-300 rounded-lg tabular-nums"
                  />
                </div>
              </div>
            </div>

            {joinByYear.length > 0 && (
              <div className="h-56">
                <Bar
                  data={{
                    labels: joinByYear.map((y) => y.year),
                    datasets: [
                      {
                        label: 'Hires',
                        data: joinByYear.map((y) => y.count),
                        backgroundColor: '#0f172a',
                        borderRadius: 6,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false } },
                    scales: { y: { beginAtZero: true, ticks: { precision: 0 } } },
                  }}
                />
              </div>
            )}
          </div>

          {renderEmployeeTable(joinEmployees)}
        </div>
      )}

      {/* 6. Active & Inactive Status Report */}
      {activeTab === 'status' && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-display font-semibold text-slate-900">
                  Active & Inactive Workforce Report
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Breakdown of employee availability and employment states
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {['all', 'Active', 'On Leave', 'Probation', 'Inactive'].map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                      statusFilter === st ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {st === 'all' ? 'All Statuses' : st}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-center">
              <div className="h-60 flex items-center justify-center">
                <Doughnut
                  data={{
                    labels: statusBreakdown.map((s) => s.status),
                    datasets: [
                      {
                        data: statusBreakdown.map((s) => s.count),
                        backgroundColor: statusBreakdown.map((s) =>
                          s.status === 'Active'
                            ? '#16a34a'
                            : s.status === 'On Leave'
                            ? '#d97706'
                            : s.status === 'Probation'
                            ? '#4f46e5'
                            : '#dc2626'
                        ),
                        borderWidth: 0,
                      },
                    ],
                  }}
                  options={{
                    responsive: true,
                    maintainAspectRatio: false,
                    cutout: '62%',
                    plugins: {
                      legend: { position: 'bottom' },
                    },
                  }}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                {statusBreakdown.map((s) => (
                  <div key={s.status} className="p-4 rounded-lg bg-slate-50 border border-slate-200">
                    <StatusIndicator status={s.status} />
                    <div className="text-xl font-display font-bold text-slate-900 mt-2 tabular-nums">
                      {s.count} employees
                    </div>
                    <div className="text-xs text-slate-500 mt-1 tabular-nums">
                      Avg Salary: {formatCurrency(s.avg_salary)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {renderEmployeeTable(statusEmployees)}
        </div>
      )}
    </div>
  );
};
