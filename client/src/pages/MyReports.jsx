import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import { getIncidents } from '../services/incidentService';
import { StatusBadge } from '../components/StatusBadge';

export default function MyReports() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getIncidents()
      .then((data) => setIncidents(Array.isArray(data) ? data : []))
      .catch(() => setIncidents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">My Reports</h1>
            <p className="text-sm text-slate-600 mt-1">Submitted emergency incidents and current status.</p>
          </div>
          <Link
            to="/citizen/report"
            className="bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            New Report
          </Link>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading reports...</div>
          ) : incidents.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No reports submitted yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3">Type</th>
                    <th className="px-6 py-3">Description</th>
                    <th className="px-6 py-3">Severity</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {incidents.map((inc) => (
                    <tr key={inc._id} className="hover:bg-slate-50">
                      <td className="px-6 py-4 font-medium text-slate-900">{inc.type}</td>
                      <td className="px-6 py-4 text-slate-600 max-w-xs truncate">
                        {inc.description || '—'}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge value={inc.severity} kind="severity" />
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge value={inc.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          to={`/incident/${inc._id}`}
                          className="text-sm font-medium text-slate-700 hover:text-slate-900 underline"
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
