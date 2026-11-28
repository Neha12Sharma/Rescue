import React from 'react';
import AdminLayout from '../layouts/AdminLayout';

export default function AdminResources() {
  return (
    <AdminLayout title="Resources">
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center shadow-sm">
        <p className="text-sm font-medium text-slate-700">No resources registered yet.</p>
      </div>
    </AdminLayout>
  );
}
