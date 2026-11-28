import React from 'react';
import AdminLayout from '../layouts/AdminLayout';

export default function AdminHospitals() {
  return (
    <AdminLayout title="Hospitals">
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-center shadow-sm">
        <p className="text-sm font-medium text-slate-700">No hospital data available.</p>
      </div>
    </AdminLayout>
  );
}
