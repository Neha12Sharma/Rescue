import React, { useContext } from 'react';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';

export default function AdminSettings() {
  const { user } = useContext(AuthContext);

  return (
    <AdminLayout title="Settings">
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Administrator Account</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Name</p>
            <p className="mt-1 text-slate-900">{user?.name || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Email</p>
            <p className="mt-1 text-slate-900">{user?.email || '—'}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500 uppercase">Role</p>
            <p className="mt-1 text-slate-900">{user?.role || 'ADMIN'}</p>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
