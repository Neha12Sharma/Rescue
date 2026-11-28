import React, { useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, RefreshCw, Search } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import { getIncidents } from '../services/incidentService';
import { StatusBadge } from '../components/StatusBadge';
import { hasValidCoordinates } from '../components/IncidentMap';

const STATUS_FILTERS = ['All', 'Reported', 'Verified', 'Assigned', 'InProgress', 'Resolved', 'Closed'];
const SEVERITY_FILTERS = ['All', 'Critical', 'High', 'Medium', 'Low', 'Informational'];
const SEVERITY_RANK = { Critical: 5, High: 4, Medium: 3, Low: 2, Informational: 1 };
const PAGE_SIZE = 10;

export default function AdminIncidents() {
  const { token } = useContext(AuthContext);
  const [incidents, setIncidents] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState('newest');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadIncidents = useCallback(() => {
    setLoading(true);
    setError('');
    getIncidents(token)
      .then((data) => setIncidents(Array.isArray(data) ? data : []))
      .catch(() => {
        setIncidents([]);
        setError('Unable to fetch incidents.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  const disasterTypes = useMemo(() => {
    const set = new Set(incidents.map((i) => i.type).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [incidents]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = incidents.filter((item) => {
      if (statusFilter !== 'All' && item.status !== statusFilter) return false;
      if (severityFilter !== 'All' && item.severity !== severityFilter) return false;
      if (typeFilter !== 'All' && item.type !== typeFilter) return false;
      if (q) {
        const coords = hasValidCoordinates(item)
          ? `${item.location.coordinates[1]}, ${item.location.coordinates[0]}`
          : '';
        const match =
          String(item._id || '').toLowerCase().includes(q) ||
          (item.type || '').toLowerCase().includes(q) ||
          (item.description || '').toLowerCase().includes(q) ||
          (item.locationName || '').toLowerCase().includes(q) ||
          coords.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'oldest') return new Date(a.createdAt) - new Date(b.createdAt);
      if (sortBy === 'severity') return (SEVERITY_RANK[b.severity] || 0) - (SEVERITY_RANK[a.severity] || 0);
      return new Date(b.createdAt) - new Date(a.createdAt);
    });
  }, [incidents, statusFilter, severityFilter, typeFilter, search, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const paginated = filtered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [statusFilter, severityFilter, typeFilter, search, sortBy]);

  return (
    <AdminLayout title="Incidents">
      <div className="space-y-5">
        {/* Search & Filter Controls */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by incident ID, type, description, or location..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 bg-white"
              >
                {SEVERITY_FILTERS.map((s) => (
                  <option key={s} value={s}>
                    Severity: {s}
                  </option>
                ))}
              </select>

              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 bg-white"
              >
                {disasterTypes.map((t) => (
                  <option key={t} value={t}>
                    Type: {t}
                  </option>
                ))}
              </select>

              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-700 bg-white"
              >
                <option value="newest">Sort: Newest first</option>
                <option value="oldest">Sort: Oldest first</option>
                <option value="severity">Sort: Highest severity</option>
              </select>

              <button
                type="button"
                onClick={loadIncidents}
                disabled={loading}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {STATUS_FILTERS.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                  statusFilter === status
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {status === 'InProgress' ? 'In Progress' : status}
              </button>
            ))}
          </div>
        </div>

        {/* Incidents Table */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {error ? (
            <div className="p-8 text-center text-sm text-red-600">{error}</div>
          ) : loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading incidents...</div>
          ) : filtered.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No incidents match your current filters.
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                      <th className="px-6 py-3">Incident ID</th>
                      <th className="px-6 py-3">Type</th>
                      <th className="px-6 py-3">Location</th>
                      <th className="px-6 py-3">Severity</th>
                      <th className="px-6 py-3">Status</th>
                      <th className="px-6 py-3">Responders</th>
                      <th className="px-6 py-3">Reported</th>
                      <th className="px-6 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {paginated.map((inc) => (
                      <tr key={inc._id} className="hover:bg-slate-50">
                        <td className="px-6 py-3.5 font-mono text-xs text-slate-500">
                          {inc._id?.slice(-8)}
                        </td>
                        <td className="px-6 py-3.5 font-medium text-slate-900">
                          <div>{inc.type}</div>
                          {inc.description && (
                            <p className="text-xs text-slate-500 max-w-xs truncate font-normal">
                              {inc.description}
                            </p>
                          )}
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-600">
                          {inc.locationName
                            ? inc.locationName
                            : hasValidCoordinates(inc)
                            ? `${Number(inc.location.coordinates[1]).toFixed(4)}, ${Number(
                                inc.location.coordinates[0]
                              ).toFixed(4)}`
                            : 'Location unavailable'}
                        </td>
                        <td className="px-6 py-3.5">
                          <StatusBadge value={inc.severity} kind="severity" />
                        </td>
                        <td className="px-6 py-3.5">
                          <StatusBadge value={inc.status} />
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-600">
                          {inc.assignedResponders?.length || 0} assigned
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-500">
                          {inc.createdAt ? new Date(inc.createdAt).toLocaleDateString() : '—'}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <Link
                            to={`/admin/incident/${inc._id}`}
                            className="inline-flex items-center px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors"
                          >
                            Manage
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Pagination */}
              <div className="px-6 py-3.5 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
                <span>
                  Showing {(currentPage - 1) * PAGE_SIZE + 1}–
                  {Math.min(currentPage * PAGE_SIZE, filtered.length)} of {filtered.length} incidents
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-medium">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    type="button"
                    disabled={currentPage >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 disabled:opacity-40"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
