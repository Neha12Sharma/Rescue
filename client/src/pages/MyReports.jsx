import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Search } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { getIncidents } from '../services/incidentService';
import { StatusBadge } from '../components/StatusBadge';

const STATUS_OPTIONS = ['All', 'Reported', 'InProgress', 'Resolved', 'Closed'];

export default function MyReports() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  useEffect(() => {
    getIncidents()
      .then((data) => setIncidents(Array.isArray(data) ? data : []))
      .catch(() => setIncidents([]))
      .finally(() => setLoading(false));
  }, []);

  const filtered = incidents.filter((inc) => {
    const matchesStatus = statusFilter === 'All' || inc.status === statusFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (inc.type || '').toLowerCase().includes(q) ||
      (inc.description || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[#111827]">My Reports</h1>
            <p className="text-sm text-slate-600 mt-1">
              Track submitted emergency incidents, locations, and response status.
            </p>
          </div>
          <Link
            to="/citizen/report"
            className="inline-flex items-center justify-center gap-2 bg-[#DC2626] hover:bg-red-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg shadow-sm transition-colors"
          >
            <AlertTriangle className="w-4 h-4" />
            New Report
          </Link>
        </div>

        {/* Search & Filter */}
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by disaster type or description..."
              className="w-full bg-white border border-slate-300 rounded-lg pl-9 pr-3.5 py-2 text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#111827]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_OPTIONS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  statusFilter === status
                    ? 'bg-[#111827] text-white border-[#111827]'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">Loading reports...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500">
              {incidents.length === 0
                ? 'No reports submitted yet.'
                : 'No reports match your search or filter.'}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3">Disaster Type</th>
                    <th className="px-6 py-3">Location</th>
                    <th className="px-6 py-3">Date</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((inc) => (
                    <tr key={inc._id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-6 py-4">
                        <p className="font-semibold text-[#111827]">{inc.type}</p>
                        {inc.description && (
                          <p className="text-xs text-slate-500 max-w-xs truncate mt-0.5">
                            {inc.description}
                          </p>
                        )}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-600">
                        {inc.location?.coordinates
                          ? `${Number(inc.location.coordinates[1]).toFixed(4)}, ${Number(inc.location.coordinates[0]).toFixed(4)}`
                          : '—'}
                      </td>
                      <td className="px-6 py-4 text-xs text-slate-500">
                        {inc.createdAt ? new Date(inc.createdAt).toLocaleString() : '—'}
                      </td>
                      <td className="px-6 py-4">
                        <StatusBadge value={inc.status} />
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Link
                          to={`/incident/${inc._id}`}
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
