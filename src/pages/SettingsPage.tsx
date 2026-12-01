import React, { useEffect, useState } from 'react';
import { Activity, Database, Info, RotateCcw } from 'lucide-react';
import { api } from '../services/api';
import type { NavSection, SettingsInfo } from '../types';
import { formatBytes } from '../utils/format';
import { ConfirmModal } from '../components/ConfirmModal';

interface SettingsPageProps {
  refreshTrigger: number;
  onNavigate?: (section: NavSection) => void;
  onResetComplete: () => void;
  onToast: (type: 'success' | 'error', message: string) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  refreshTrigger,
  onNavigate,
  onResetComplete,
  onToast,
}) => {
  const [info, setInfo] = useState<SettingsInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api
      .getSettings()
      .then((res) => {
        if (active) setInfo(res);
      })
      .catch(() => {
        if (active) onToast('error', 'Failed to load settings details');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refreshTrigger, onToast]);

  const handleConfirmReset = async () => {
    setResetting(true);
    try {
      const res = await api.resetSampleData();
      onToast('success', res.message);
      setConfirmOpen(false);
      onResetComplete();
    } catch (err) {
      onToast('error', err instanceof Error ? err.message : 'Failed to reset sample data');
    } finally {
      setResetting(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-display font-bold text-slate-900 tracking-tight">
          System Settings
        </h1>
        <p className="text-sm text-slate-500 mt-1">
          Application metadata, SQLite database diagnostics, and sample dataset management.
        </p>
      </div>

      {loading || !info ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="h-56 bg-white border border-slate-200 rounded-xl animate-pulse" />
          <div className="h-56 bg-white border border-slate-200 rounded-xl animate-pulse" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Application Information */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Info className="w-5 h-5 text-[#1d64d8]" />
              <h2 className="text-base font-display font-semibold text-slate-900">
                Application Information
              </h2>
            </div>

            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-500">Application Name</span>
                <span className="font-medium text-slate-900">{info.application.name}</span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-500">Version</span>
                <span className="font-mono font-medium text-slate-900">{info.application.version}</span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-500">Runtime Environment</span>
                <span className="font-medium text-slate-900 capitalize">{info.application.environment}</span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-500">Node.js Runtime</span>
                <span className="font-mono text-slate-900">{info.application.nodeVersion}</span>
              </div>
            </div>
          </div>

          {/* Database Information */}
          <div className="bg-white border border-slate-200 rounded-lg p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Database className="w-5 h-5 text-[#1d64d8]" />
              <h2 className="text-base font-display font-semibold text-slate-900">
                Database Information
              </h2>
            </div>

            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-500">Database Engine</span>
                <span className="font-medium text-slate-900">
                  {info.database.engine} {info.database.sqliteVersion}
                </span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-500">Storage File</span>
                <span className="font-mono text-xs text-slate-900">{info.database.path}</span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-500">Journal Mode</span>
                <span className="font-mono text-slate-900">{info.database.journalMode}</span>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <span className="text-slate-500">Database File Size</span>
                <span className="font-mono text-slate-900 tabular-nums">
                  {formatBytes(info.database.sizeBytes)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Record Counts */}
      {info && (
        <div className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between gap-4 mb-4">
            <h2 className="text-base font-display font-semibold text-slate-900">
              Stored Record Counts
            </h2>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('activity')}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#1d64d8] bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors"
              >
                <Activity className="w-3.5 h-3.5" />
                <span>View Activity Log</span>
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Employee Records</div>
              <div className="text-2xl font-display font-bold text-slate-900 mt-1 tabular-nums">
                {info.counts.employees}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Departments</div>
              <div className="text-2xl font-display font-bold text-slate-900 mt-1 tabular-nums">
                {info.counts.departments}
              </div>
            </div>
            <div className="p-4 rounded-lg bg-slate-50 border border-slate-200">
              <div className="text-xs text-slate-500">Activity Log Entries</div>
              <div className="text-2xl font-display font-bold text-slate-900 mt-1 tabular-nums">
                {info.counts.activityLogs}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* REST API Specification Reference (/api/v1/employees) */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="bg-[#34495e] text-white px-6 py-3.5">
          <h2 className="text-base font-display font-semibold text-white">
            REST API Specification Endpoints
          </h2>
          <p className="text-xs text-slate-200 mt-0.5">
            Live endpoints aligned with the Employee Management System specification (/api/v1/employees)
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-700">
                <th className="py-2.5 px-4 font-semibold">Operation</th>
                <th className="py-2.5 px-4 font-semibold">Method</th>
                <th className="py-2.5 px-4 font-semibold">Endpoint</th>
                <th className="py-2.5 px-4 font-semibold">Input / Query</th>
                <th className="py-2.5 px-4 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {[
                ['EmpAdd', 'POST', '/api/v1/employees', 'JSON { empName, doj, gender, bsalary }', '201'],
                ['EmpDisplay', 'GET', '/api/v1/employees', 'None', '200'],
                ['EmpGetById', 'GET', '/api/v1/employees/{empNo}', 'Path: empNo', '200'],
                ['EmpUpdate', 'PUT', '/api/v1/employees/{empNo}', 'Path: empNo + JSON body', '200'],
                ['EmpDelete', 'DELETE', '/api/v1/employees/{empNo}', 'Path: empNo', '204'],
                ['Rep: Prefix', 'GET', '/api/v1/employees/reports/prefix', 'Query: ?letter=', '200'],
                ['Rep: Service', 'GET', '/api/v1/employees/reports/experience', 'Query: ?years=', '200'],
                ['Rep: Salary', 'GET', '/api/v1/employees/reports/salary', 'Query: ?minSalary=', '200'],
              ].map(([op, method, endpoint, input, status]) => (
                <tr key={op} className="hover:bg-slate-50">
                  <td className="py-2.5 px-4 font-medium text-slate-900">{op}</td>
                  <td className="py-2.5 px-4 font-mono text-[#1d64d8] font-semibold">{method}</td>
                  <td className="py-2.5 px-4 font-mono text-slate-700">{endpoint}</td>
                  <td className="py-2.5 px-4 text-slate-600">{input}</td>
                  <td className="py-2.5 px-4 text-right font-mono text-slate-900 tabular-nums">{status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Reset Sample Data */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-display font-semibold text-slate-900">
            Reset Sample Data
          </h2>
          <p className="text-sm text-slate-500 mt-1">
            Restore the SQLite database to the initial 6 departments and 24 sample employee records.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmOpen(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-rose-700 bg-white border border-rose-200 hover:bg-rose-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reset Sample Data</span>
        </button>
      </div>

      <ConfirmModal
        open={confirmOpen}
        title="Reset Sample Data?"
        message="This will erase any custom employees, departments, and edits you have made, and restore the default 6 departments and 24 sample employees."
        confirmLabel="Reset Database"
        loading={resetting}
        onConfirm={handleConfirmReset}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
};
