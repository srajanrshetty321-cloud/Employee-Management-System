import React from 'react';
import { Menu, Plus } from 'lucide-react';
import type { NavSection } from '../types';

interface TopHeaderProps {
  activeSection: NavSection;
  selectedEmployeeName?: string;
  onOpenMobileNav: () => void;
  onAddEmployee: () => void;
}

const SECTION_LABELS: Record<NavSection, string> = {
  dashboard: 'Dashboard',
  employees: 'Employees',
  'employee-details': 'Employee Profile',
  departments: 'Departments',
  reports: 'Reports',
  activity: 'Activity Log',
  settings: 'Settings',
};

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeSection,
  selectedEmployeeName,
  onOpenMobileNav,
  onAddEmployee,
}) => {
  return (
    <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 shrink-0">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          aria-label="Open navigation menu"
        >
          <Menu className="w-5 h-5" />
        </button>

        <nav className="flex items-center gap-2 text-sm min-w-0" aria-label="Breadcrumb">
          <span className="text-slate-500 whitespace-nowrap hidden sm:inline">Workspace</span>
          <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
          {activeSection === 'employee-details' ? (
            <>
              <span className="text-slate-500 whitespace-nowrap">Employees</span>
              <span className="text-slate-300" aria-hidden="true">/</span>
              <span className="font-display font-semibold text-slate-900 truncate">
                {selectedEmployeeName || 'Profile'}
              </span>
            </>
          ) : (
            <span className="font-display font-semibold text-slate-900 truncate">
              {SECTION_LABELS[activeSection]}
            </span>
          )}
        </nav>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onAddEmployee}
          className="inline-flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium rounded-lg transition-colors duration-150 whitespace-nowrap shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>Add Employee</span>
        </button>
      </div>
    </header>
  );
};
