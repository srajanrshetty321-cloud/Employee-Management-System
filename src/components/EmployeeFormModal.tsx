import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type {
  Department,
  Employee,
  EmployeeFormInput,
  EmployeeStatus,
  Gender,
} from '../types';

interface EmployeeFormModalProps {
  open: boolean;
  mode: 'create' | 'edit';
  initialEmployee?: Employee | null;
  nextEmployeeCode: string;
  departments: Department[];
  onSubmit: (data: EmployeeFormInput) => Promise<void>;
  onClose: () => void;
}

const GENDERS: Gender[] = ['Male', 'Female', 'Other', 'Non-Binary', 'Prefer not to say'];
const STATUSES: EmployeeStatus[] = ['Active', 'On Leave', 'Probation', 'Inactive'];

export const EmployeeFormModal: React.FC<EmployeeFormModalProps> = ({
  open,
  mode,
  initialEmployee,
  nextEmployeeCode,
  departments,
  onSubmit,
  onClose,
}) => {
  const [employeeCode, setEmployeeCode] = useState('');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [gender, setGender] = useState<Gender>('Male');
  const [dateOfBirth, setDateOfBirth] = useState('1995-01-15');
  const [departmentId, setDepartmentId] = useState<number>(departments[0]?.id || 1);
  const [designation, setDesignation] = useState('');
  const [joiningDate, setJoiningDate] = useState(new Date().toISOString().slice(0, 10));
  const [salary, setSalary] = useState('75000');
  const [experience, setExperience] = useState('2');
  const [status, setStatus] = useState<EmployeeStatus>('Active');
  const [address, setAddress] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError('');
    if (mode === 'edit' && initialEmployee) {
      setEmployeeCode(initialEmployee.employee_code);
      setFullName(initialEmployee.full_name);
      setEmail(initialEmployee.email);
      setPhone(initialEmployee.phone);
      setGender(initialEmployee.gender);
      setDateOfBirth(initialEmployee.date_of_birth);
      setDepartmentId(initialEmployee.department_id);
      setDesignation(initialEmployee.designation);
      setJoiningDate(initialEmployee.joining_date);
      setSalary(String(initialEmployee.salary));
      setExperience(String(initialEmployee.experience));
      setStatus(initialEmployee.status);
      setAddress(initialEmployee.address);
    } else {
      setEmployeeCode(nextEmployeeCode || 'EMP-1025');
      setFullName('');
      setEmail('');
      setPhone('');
      setGender('Male');
      setDateOfBirth('1996-06-15');
      setDepartmentId(departments[0]?.id || 1);
      setDesignation('');
      setJoiningDate(new Date().toISOString().slice(0, 10));
      setSalary('750000');
      setExperience('2');
      setStatus('Active');
      setAddress('');
    }
  }, [open, mode, initialEmployee, nextEmployeeCode, departments]);

  const handleReset = () => {
    setError('');
    setFullName('');
    setEmail('');
    setPhone('');
    setGender('Male');
    setDateOfBirth('1996-06-15');
    setDepartmentId(departments[0]?.id || 1);
    setDesignation('');
    setJoiningDate(new Date().toISOString().slice(0, 10));
    setSalary('750000');
    setExperience('2');
    setStatus('Active');
    setAddress('');
  };

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const parsedSalary = Number(salary);
    const parsedExp = Number(experience);
    const todayIso = new Date().toISOString().slice(0, 10);
    if (joiningDate > todayIso) {
      setError('Date of joining cannot be in the future.');
      return;
    }
    if (!Number.isFinite(parsedSalary) || parsedSalary <= 0) {
      setError('Basic salary must be greater than 0.');
      return;
    }
    if (!Number.isFinite(parsedExp) || parsedExp < 0 || parsedExp > 60) {
      setError('Experience must be between 0 and 60 years.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        ...(mode === 'create' ? { employee_code: employeeCode } : {}),
        full_name: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        gender,
        date_of_birth: dateOfBirth,
        department_id: Number(departmentId),
        designation: designation.trim(),
        joining_date: joiningDate,
        salary: parsedSalary,
        experience: parsedExp,
        status,
        address: address.trim(),
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save employee');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 overflow-y-auto">
      <div
        className="bg-white rounded-xl border border-slate-200 shadow-xl w-full max-w-2xl my-8 overflow-hidden"
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-form-title"
      >
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div>
            <h2 id="employee-form-title" className="text-lg font-display font-semibold text-slate-900">
              {mode === 'create' ? 'Add New Employee' : 'Edit Employee Profile'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {mode === 'create'
                ? 'Create a new workforce record with an auto-generated unique ID.'
                : `Updating record for ${initialEmployee?.employee_code}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto">
          {error && (
            <div className="px-4 py-3 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Employee ID (Auto-generated)
              </label>
              <input
                type="text"
                value={employeeCode}
                readOnly
                className="w-full px-3 py-2 text-sm font-mono bg-slate-100 border border-slate-200 rounded-lg text-slate-700 cursor-not-allowed"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Full Name <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Priya Sharma"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Email Address <span className="text-rose-600">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Phone Number <span className="text-rose-600">*</span>
              </label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+1 (415) 555-0199"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Gender <span className="text-rose-600">*</span>
              </label>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                {GENDERS.map((g) => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Date of Birth <span className="text-rose-600">*</span>
              </label>
              <input
                type="date"
                required
                value={dateOfBirth}
                onChange={(e) => setDateOfBirth(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Department <span className="text-rose-600">*</span>
              </label>
              <select
                value={departmentId}
                onChange={(e) => setDepartmentId(Number(e.target.value))}
                required
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                {departments.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Designation <span className="text-rose-600">*</span>
              </label>
              <input
                type="text"
                required
                value={designation}
                onChange={(e) => setDesignation(e.target.value)}
                placeholder="e.g. Software Engineer"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Date of Joining <span className="text-rose-600">*</span>
              </label>
              <input
                type="date"
                required
                max={new Date().toISOString().slice(0, 10)}
                value={joiningDate}
                onChange={(e) => setJoiningDate(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Basic Salary (INR ₹) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                required
                min="1"
                step="0.01"
                value={salary}
                onChange={(e) => setSalary(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Experience (Years) <span className="text-rose-600">*</span>
              </label>
              <input
                type="number"
                required
                min="0"
                max="60"
                step="0.5"
                value={experience}
                onChange={(e) => setExperience(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1.5">
                Employment Status <span className="text-rose-600">*</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as EmployeeStatus)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Residential Address <span className="text-rose-600">*</span>
            </label>
            <textarea
              required
              rows={2}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              placeholder="Street address, city, state"
              className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            {mode === 'create' && (
              <button
                type="button"
                onClick={handleReset}
                disabled={submitting}
                className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors mr-auto"
              >
                Reset
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors disabled:opacity-60"
            >
              {submitting
                ? 'Saving...'
                : mode === 'create'
                ? 'Add Employee'
                : 'Update Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
