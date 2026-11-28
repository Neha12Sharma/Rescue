import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, CheckCircle2, Clock, FileText, Radio } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { getIncidents } from '../services/incidentService';
import { StatusBadge } from '../components/StatusBadge';

export default function CitizenDashboard() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getIncidents()
      .then((data) => setIncidents(Array.isArray(data) ? data : []))
      .catch(() => setIncidents([]))
      .finally(() => setLoading(false));
  }, []);

  const totalCount = incidents.length;
  const pendingCount = incidents.filter((i) => i.status === 'Reported').length;
  const activeCount = incidents.filter((i) => i.status === 'InProgress').length;
  const resolvedCount = incidents.filter(
    (i) => i.status === 'Resolved' || i.status === 'Closed'
  ).length;

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#111827]">
              Emergency Dashboard
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Live overview of submitted emergency reports and response status.
            </p>
          </div>
          <Link
            to="/citizen/report"
            className="inline-flex items-center justify-center gap-2 bg-[#DC2626] hover:bg-red-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg shadow-sm transition-colors"
          >
            <AlertTriangle className="w-4 h-4" />
            Report Emergency
          </Link>
        </div>

        {/* Stat Cards (strictly derived from real API data) */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Total Reports
              </span>
              <FileText className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-2xl font-bold text-[#111827] mt-2">{totalCount}</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Pending
              </span>
              <Clock className="w-4 h-4 text-[#DC2626]" />
            </div>
            <p className="text-2xl font-bold text-[#DC2626] mt-2">{pendingCount}</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Active Emergencies
              </span>
              <Radio className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-2xl font-bold text-amber-600 mt-2">{activeCount}</p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Resolved
              </span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold text-emerald-600 mt-2">{resolvedCount}</p>
          </div>
        </div>

        {/* Recent Emergency Reports Table */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#111827]">Recent Emergency Reports</h2>
            <Link
              to="/citizen/reports"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-[#111827]"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="px-6 py-10 text-sm text-slate-500 text-center">Loading incidents...</div>
          ) : incidents.length === 0 ? (
            <div className="px-6 py-10 text-sm text-slate-500 text-center">
              No incidents reported yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3">Disaster Type</th>
                    <th className="px-6 py-3">Location</th>
                    <th className="px-6 py-3">Reported</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {incidents.slice(0, 6).map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4 font-semibold text-[#111827]">{item.type}</td>
                      <td className="px-6 py-4 text-slate-600 text-xs">
                        {item.location?.coordinates
                          ? `${Number(item.location.coordinates[1]).toFixed(4)}, ${Number(item.location.coordinates[0]).toFixed(4)}`
                          : '—'}
                      </td>
                      <td className="px-6 py-4 text-slate-500 text-xs">
                        {item.createdAt ? new Date(item.createdAt).toLocaleString() : '—'}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge value={item.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          to={`/incident/${item._id}`}
                          className="text-xs font-semibold text-[#111827] hover:text-[#DC2626] underline"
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
