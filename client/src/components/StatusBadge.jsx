import React from 'react';

const STATUS_STYLES = {
  Reported: 'bg-red-50 text-red-700 border-red-200',
  Verified: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Assigned: 'bg-purple-50 text-purple-700 border-purple-200',
  InProgress: 'bg-amber-50 text-amber-700 border-amber-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
  Accepted: 'bg-blue-50 text-blue-700 border-blue-200',
  'In Transit': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Arrived: 'bg-purple-50 text-purple-700 border-purple-200',
  Declined: 'bg-red-50 text-red-700 border-red-200',
  'En Route': 'bg-indigo-50 text-indigo-700 border-indigo-200',
  'On Scene': 'bg-purple-50 text-purple-700 border-purple-200',
  Completed: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Requested: 'bg-amber-50 text-amber-700 border-amber-200',
  'Under Review': 'bg-blue-50 text-blue-700 border-blue-200',
  Approved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border-red-200',
  Dispatched: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Received: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-700 border-slate-200',
};

const SEVERITY_STYLES = {
  Critical: 'bg-red-50 text-red-700 border-red-200',
  High: 'bg-orange-50 text-orange-700 border-orange-200',
  Medium: 'bg-amber-50 text-amber-700 border-amber-200',
  Low: 'bg-blue-50 text-blue-700 border-blue-200',
  Informational: 'bg-slate-100 text-slate-600 border-slate-200',
};

export function StatusBadge({ value, kind = 'status' }) {
  const map = kind === 'severity' ? SEVERITY_STYLES : STATUS_STYLES;
  const style = map[value] || 'bg-slate-100 text-slate-700 border-slate-200';
  const label = value === 'InProgress' ? 'In Progress' : value || 'Unknown';
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${style}`}>
      {label}
    </span>
  );
}
