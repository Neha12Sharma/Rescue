import React, { useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import { getIncidents } from '../services/incidentService';
import { StatusBadge } from '../components/StatusBadge';
import IncidentMap from '../components/IncidentMap';

export default function AdminDashboard() {
  const { token } = useContext(AuthContext);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getIncidents(token)
      .then((data) => setIncidents(Array.isArray(data) ? data : []))
      .catch(() => setIncidents([]))
      .finally(() => setLoading(false));
  }, [token]);

  const counts = {
    total: incidents.length,
    critical: incidents.filter((i) => i.severity === 'Critical').length,
    high: incidents.filter((i) => i.severity === 'High').length,
    medium: incidents.filter((i) => i.severity === 'Medium').length,
    low: incidents.filter((i) => i.severity === 'Low').length,
    reported: incidents.filter((i) => i.status === 'Reported').length,
    inProgress: incidents.filter((i) => i.status === 'InProgress').length,
    resolved: incidents.filter((i) => i.status === 'Resolved' || i.status === 'Closed').length,
  };

  return (
    <AdminLayout title="Dashboard">
      <div className="space-y-6">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Incidents</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{counts.total}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Reported</p>
            <p className="text-2xl font-bold text-red-600 mt-1">{counts.reported}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">In Progress</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{counts.inProgress}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Resolved</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{counts.resolved}</p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Critical</span>
            <span className="text-sm font-bold text-red-600">{counts.critical}</span>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">High</span>
            <span className="text-sm font-bold text-orange-600">{counts.high}</span>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Medium</span>
            <span className="text-sm font-bold text-amber-600">{counts.medium}</span>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex items-center justify-between">
            <span className="text-xs font-medium text-slate-500">Low</span>
            <span className="text-sm font-bold text-blue-600">{counts.low}</span>
          </div>
        </div>

        <IncidentMap incidents={incidents} />

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Incidents</h2>
            <Link to="/admin/incidents" className="text-xs font-medium text-slate-600 hover:text-slate-900">
              View all
            </Link>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading incidents...</div>
          ) : incidents.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No data available.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3">Type</th>
                    <th className="px-6 py-3">Severity</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3">Reported</th>
                    <th className="px-6 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {incidents.slice(0, 8).map((inc) => (
                    <tr key={inc._id} className="hover:bg-slate-50">
                      <td className="px-6 py-3.5 font-medium text-slate-900">{inc.type}</td>
                      <td className="px-6 py-3.5">
                        <StatusBadge value={inc.severity} kind="severity" />
                      </td>
                      <td className="px-6 py-3.5">
                        <StatusBadge value={inc.status} />
                      </td>
                      <td className="px-6 py-3.5 text-slate-500 text-xs">
                        {inc.createdAt ? new Date(inc.createdAt).toLocaleString() : '—'}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <Link
                          to={`/admin/incident/${inc._id}`}
                          className="text-xs font-medium text-slate-700 hover:text-slate-900 underline"
                        >
                          Manage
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
