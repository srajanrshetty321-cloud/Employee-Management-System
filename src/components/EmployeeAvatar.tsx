import React from 'react';

interface EmployeeAvatarProps {
  name: string;
  size?: 'sm' | 'md' | 'lg';
}

const TONE_CLASSES = [
  'bg-blue-50 text-[#1d64d8] border-blue-200',
  'bg-slate-100 text-[#2c3e50] border-slate-300',
  'bg-sky-50 text-sky-800 border-sky-200',
  'bg-cyan-50 text-cyan-800 border-cyan-200',
  'bg-emerald-50 text-emerald-800 border-emerald-200',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'EM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getToneIndex(name: string): number {
  let sum = 0;
  for (let i = 0; i < name.length; i++) {
    sum += name.charCodeAt(i);
  }
  return sum % TONE_CLASSES.length;
}

export const EmployeeAvatar: React.FC<EmployeeAvatarProps> = ({ name, size = 'md' }) => {
  const initials = getInitials(name);
  const tone = TONE_CLASSES[getToneIndex(name)];

  const sizeClass =
    size === 'lg'
      ? 'w-16 h-16 text-lg font-semibold'
      : size === 'sm'
      ? 'w-8 h-8 text-xs font-semibold'
      : 'w-9 h-9 text-xs font-semibold';

  return (
    <div
      className={`${sizeClass} ${tone} rounded-lg border flex items-center justify-center shrink-0 select-none font-display tracking-tight`}
      aria-hidden="true"
    >
      {initials}
    </div>
  );
};
