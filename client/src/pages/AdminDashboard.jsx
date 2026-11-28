import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  Building2,
  Package,
  RefreshCw,
  Users,
  ArrowRight,
  CheckCircle2,
  Clock,
  ShieldAlert,
} from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import { getIncidents } from '../services/incidentService';
import { getAdminHospitals, getResources, getResponders } from '../services/adminService';
import { StatusBadge } from '../components/StatusBadge';
import IncidentMap, { hasValidCoordinates } from '../components/IncidentMap';

export default function AdminDashboard() {
  const { token } = useContext(AuthContext);
  const [incidents, setIncidents] = useState([]);
  const [responders, setResponders] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [incData, respData, hospData, resData] = await Promise.all([
        getIncidents(token),
        getResponders({}, token).catch(() => []),
        getAdminHospitals({}, token).catch(() => []),
        getResources({}, token).catch(() => []),
      ]);
      setIncidents(Array.isArray(incData) ? incData : []);
      setResponders(Array.isArray(respData) ? respData : []);
      setHospitals(Array.isArray(hospData) ? hospData : []);
      setResources(Array.isArray(resData) ? resData : []);
    } catch {
      setIncidents([]);
      setError('Unable to load dashboard data from the server.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    fetchDashboardData();
  }, [fetchDashboardData]);

  const counts = {
    total: incidents.length,
    critical: incidents.filter((i) => i.severity === 'Critical').length,
    high: incidents.filter((i) => i.severity === 'High').length,
    medium: incidents.filter((i) => i.severity === 'Medium').length,
    low: incidents.filter((i) => i.severity === 'Low').length,
    reported: incidents.filter((i) => i.status === 'Reported' || i.status === 'Verified').length,
    active: incidents.filter((i) => i.status === 'Assigned' || i.status === 'InProgress').length,
    resolved: incidents.filter((i) => i.status === 'Resolved' || i.status === 'Closed').length,
  };

  const availableResponders = responders.filter((r) => r.availability === 'Available').length;
  const totalAvailableBeds = hospitals.reduce(
    (sum, h) => sum + (h.capacity?.availableBeds || 0),
    0
  );
  const availableResources = resources.filter((r) => r.status === 'Available').length;

  return (
    <AdminLayout title="Dashboard">
      <div className="space-y-6">
        {/* Top Action Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Operations Overview</h2>
            <p className="text-xs text-slate-500">
              Live incident metrics, field capacity, and geospatial monitoring.
            </p>
          </div>
          <button
            type="button"
            onClick={fetchDashboardData}
            disabled={loading}
            className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-lg shadow-sm transition-colors disabled:opacity-50 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Data
          </button>
        </div>

        {/* Primary Incident Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Total Incidents</p>
              <AlertCircle className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-1.5">{counts.total}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Pending / Verified</p>
              <ShieldAlert className="w-4 h-4 text-red-500" />
            </div>
            <p className="text-2xl font-bold text-red-600 mt-1.5">{counts.reported}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Assigned / In Progress</p>
              <Clock className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-bold text-amber-600 mt-1.5">{counts.active}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">Resolved / Closed</p>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="text-2xl font-bold text-emerald-600 mt-1.5">{counts.resolved}</p>
          </div>
        </div>

        {/* Severity Breakdown + Operational Readiness */}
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

        {/* Quick Actions & Operational Capacity */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/admin/incidents"
            className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 shadow-sm flex items-center justify-between transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-red-50 flex items-center justify-center">
                <AlertCircle className="w-4 h-4 text-red-600" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900">Manage Incidents</p>
                <p className="text-[11px] text-slate-500">{counts.total} total reports</p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700" />
          </Link>

          <Link
            to="/admin/responders"
            className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 shadow-sm flex items-center justify-between transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-blue-50 flex items-center justify-center">
                <Users className="w-4 h-4 text-blue-600" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900">Responders</p>
                <p className="text-[11px] text-slate-500">
                  {availableResponders} / {responders.length} available
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700" />
          </Link>

          <Link
            to="/admin/hospitals"
            className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 shadow-sm flex items-center justify-between transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-emerald-50 flex items-center justify-center">
                <Building2 className="w-4 h-4 text-emerald-600" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900">Hospitals</p>
                <p className="text-[11px] text-slate-500">
                  {hospitals.length} facilities · {totalAvailableBeds} beds
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700" />
          </Link>

          <Link
            to="/admin/resources"
            className="bg-white border border-slate-200 hover:border-slate-300 rounded-xl p-4 shadow-sm flex items-center justify-between transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-lg bg-amber-50 flex items-center justify-center">
                <Package className="w-4 h-4 text-amber-600" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-900">Resources</p>
                <p className="text-[11px] text-slate-500">
                  {availableResources} / {resources.length} ready
                </p>
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-slate-700" />
          </Link>
        </div>

        {/* Live Incident Map */}
        <IncidentMap
          incidents={incidents}
          loading={loading}
          error={error}
          onRefresh={fetchDashboardData}
        />

        {/* Recent Incidents Table */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Incidents</h2>
            <div className="flex items-center gap-4">
              <Link to="/admin/analytics" className="text-xs font-medium text-slate-600 hover:text-slate-900 inline-flex items-center gap-1">
                <BarChart3 className="w-3.5 h-3.5" />
                Analytics
              </Link>
              <Link to="/admin/incidents" className="text-xs font-medium text-slate-700 hover:text-slate-900 underline">
                View all
              </Link>
            </div>
          </div>

          {error ? (
            <div className="p-8 text-center text-sm text-red-600">{error}</div>
          ) : loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading incidents...</div>
          ) : incidents.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No incidents reported yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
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
                  {incidents.slice(0, 8).map((inc) => (
                    <tr key={inc._id} className="hover:bg-slate-50">
                      <td className="px-6 py-3.5 font-medium text-slate-900">{inc.type}</td>
                      <td className="px-6 py-3.5 text-xs">
                        {inc.locationName ? (
                          <span className="text-slate-700 font-medium">{inc.locationName}</span>
                        ) : hasValidCoordinates(inc) ? (
                          <span className="text-slate-600">
                            {Number(inc.location.coordinates[1]).toFixed(4)},{' '}
                            {Number(inc.location.coordinates[0]).toFixed(4)}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">Location unavailable</span>
                        )}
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
