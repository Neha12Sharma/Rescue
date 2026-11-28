import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import { getIncidents } from '../services/incidentService';
import { StatusBadge } from '../components/StatusBadge';

const STATUS_FILTERS = ['All', 'Reported', 'InProgress', 'Resolved', 'Closed'];

export default function AdminIncidents() {
  const { token } = useContext(AuthContext);
  const [incidents, setIncidents] = useState([]);
  const [filter, setFilter] = useState('All');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    getIncidents(token)
      .then((data) => setIncidents(Array.isArray(data) ? data : []))
      .catch(() => setIncidents([]))
      .finally(() => setLoading(false));
  }, [token]);

  const filtered =
    filter === 'All' ? incidents : incidents.filter((item) => item.status === filter);

  return (
    <AdminLayout title="Incidents">
      <div className="space-y-6">
        <div className="flex flex-wrap items-center gap-2">
          {STATUS_FILTERS.map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setFilter(status)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                filter === status
                  ? 'bg-slate-900 text-white border-slate-900'
                  : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {status}
            </button>
          ))}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading incidents...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No matching incidents.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3">Type</th>
                    <th className="px-6 py-3">Description</th>
                    <th className="px-6 py-3">Severity</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((inc) => (
                    <tr key={inc._id} className="hover:bg-slate-50">
                      <td className="px-6 py-3.5 font-medium text-slate-900">{inc.type}</td>
                      <td className="px-6 py-3.5 text-slate-600 max-w-xs truncate">
                        {inc.description || '—'}
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge value={inc.severity} kind="severity" />
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge value={inc.status} />
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <Link
                          to={`/admin/incident/${inc._id}`}
                          className="text-xs font-medium text-slate-700 hover:text-slate-900 underline"
                        >
                          Open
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
    </AdminLayout>
  );
}
