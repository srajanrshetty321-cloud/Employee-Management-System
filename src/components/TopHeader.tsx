import React, { useEffect, useRef, useState } from 'react';
import { Activity, Menu, Search, Settings, User, X } from 'lucide-react';
import type { NavSection } from '../types';

interface TopHeaderProps {
  activeSection: NavSection;
  onNavigate: (section: NavSection) => void;
  mobileOpen: boolean;
  onOpenMobileNav: () => void;
  onCloseMobileNav: () => void;
  globalSearch: string;
  onGlobalSearchSubmit: (query: string) => void;
}

const NAV_LINKS: Array<{ id: NavSection; label: string }> = [
  { id: 'employees', label: 'Employees' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'departments', label: 'Departments' },
  { id: 'reports', label: 'Reports' },
  { id: 'settings', label: 'Settings' },
];

export const TopHeader: React.FC<TopHeaderProps> = ({
  activeSection,
  onNavigate,
  mobileOpen,
  onOpenMobileNav,
  onCloseMobileNav,
  globalSearch,
  onGlobalSearchSubmit,
}) => {
  const [searchValue, setSearchValue] = useState(globalSearch);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const effectiveActive = activeSection === 'employee-details' ? 'employees' : activeSection;

  useEffect(() => {
    setSearchValue(globalSearch);
  }, [globalSearch]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchForm = (e: React.FormEvent) => {
    e.preventDefault();
    onGlobalSearchSubmit(searchValue.trim());
  };

  return (
    <>
      <header className="h-14 bg-[#f8f9fa] text-slate-800 border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2.5 sm:gap-5 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileNav}
            className="md:hidden p-1.5 -ml-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 rounded-md transition-colors shrink-0"
            aria-label="Open navigation menu"
          >
            <Menu className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('employees')}
            className="text-base sm:text-lg font-display font-bold tracking-tight text-slate-900 whitespace-nowrap truncate focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
          >
            Employee Management System
          </button>

          <nav className="hidden md:flex items-center gap-4 lg:gap-5 ml-2" aria-label="Primary navigation">
            {NAV_LINKS.map((item) => {
              const isActive = effectiveActive === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onNavigate(item.id)}
                  className={`py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors border-b-2 ${
                    isActive
                      ? 'text-[#0d6efd] border-[#0d6efd]'
                      : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <form onSubmit={handleSearchForm} className="hidden sm:flex items-center">
            <input
              type="text"
              value={searchValue}
              onChange={(e) => {
                setSearchValue(e.target.value);
                if (e.target.value === '') {
                  onGlobalSearchSubmit('');
                }
              }}
              placeholder="Search employees..."
              aria-label="Quick search employees"
              className="w-40 lg:w-52 px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-l focus:outline-none focus:ring-1 focus:ring-[#0d6efd] focus:border-[#0d6efd]"
            />
            <button
              type="submit"
              aria-label="Run search"
              className="px-2.5 py-1.5 bg-slate-600 hover:bg-slate-700 text-white border border-slate-600 rounded-r transition-colors flex items-center justify-center"
            >
              <Search className="w-3.5 h-3.5" />
            </button>
          </form>

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setUserMenuOpen((v) => !v)}
              className="w-8 h-8 rounded-full bg-slate-200 hover:bg-slate-300 text-slate-600 flex items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              aria-label="Account and system menu"
              aria-expanded={userMenuOpen}
            >
              <User className="w-4 h-4" />
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-48 bg-white border border-slate-200 rounded-lg shadow-lg py-1.5 z-50 text-sm">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('activity');
                    setUserMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                >
                  <Activity className="w-4 h-4 text-slate-500" />
                  <span>Activity Log</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('settings');
                    setUserMenuOpen(false);
                  }}
                  className="w-full px-3.5 py-2 text-left text-slate-700 hover:bg-slate-50 flex items-center gap-2"
                >
                  <Settings className="w-4 h-4 text-slate-500" />
                  <span>System Settings</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/50 transition-opacity"
            onClick={onCloseMobileNav}
            aria-hidden="true"
          />
          <div className="relative z-10 w-64 bg-[#435d7d] text-white h-full flex flex-col border-r border-slate-700">
            <div className="h-14 px-5 flex items-center justify-between border-b border-white/15">
              <span className="font-display font-semibold text-base whitespace-nowrap">Navigation</span>
              <button
                type="button"
                onClick={onCloseMobileNav}
                className="p-1.5 text-slate-200 hover:text-white rounded-md"
                aria-label="Close navigation"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="p-3 space-y-1 flex-1">
              {NAV_LINKS.map((item) => {
                const isActive = effectiveActive === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onNavigate(item.id);
                      onCloseMobileNav();
                    }}
                    className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                      isActive ? 'bg-[#0d6efd] text-white' : 'text-slate-100 hover:bg-white/10'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  onNavigate('activity');
                  onCloseMobileNav();
                }}
                className={`w-full text-left px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  activeSection === 'activity' ? 'bg-[#0d6efd] text-white' : 'text-slate-100 hover:bg-white/10'
                }`}
              >
                Activity Log
              </button>
            </nav>
          </div>
        </div>
      )}
    </>
  );
};
