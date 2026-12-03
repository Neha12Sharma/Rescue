import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Radio,
  RefreshCw,
} from 'lucide-react';
import ResponderLayout from '../layouts/ResponderLayout';
import { AuthContext } from '../context/AuthContext';
import { getResponderMe, updateResponderAvailability } from '../services/responderService';
import { StatusBadge } from '../components/StatusBadge';

export default function ResponderDashboard() {
  const { token } = useContext(AuthContext);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingAvail, setUpdatingAvail] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await getResponderMe(token);
      setData(res);
    } catch {
      setError('Unable to load responder dashboard.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleAvailabilityChange = async (availability) => {
    setError('');
    setMessage('');
    setUpdatingAvail(true);
    try {
      await updateResponderAvailability(availability, token);
      setMessage(`Availability updated to ${availability}.`);
      await loadDashboard();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update availability.');
    } finally {
      setUpdatingAvail(false);
    }
  };

  const responder = data?.responder;
  const stats = data?.stats || {};
  const activeMission = data?.activeMission;
  const recentAssignments = data?.recentAssignments || [];
  const notifications = data?.notifications || [];

  return (
    <ResponderLayout title="Responder Dashboard" responderInfo={responder}>
      <div className="space-y-6">
        {/* Top Responder Header & Availability Quick Control */}
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {responder?.name || 'Responder Operations'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {responder?.roleType || 'Field Unit'}
              {responder?.unit ? ` · ${responder.unit}` : ''}
              {responder?.assignedArea ? ` · Area: ${responder.assignedArea}` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              aria-label="Update availability"
              disabled={updatingAvail}
              value={responder?.availability || 'Available'}
              onChange={(e) => handleAvailabilityChange(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold bg-white text-slate-800 disabled:opacity-60"
            >
              <option value="Available">Available</option>
              <option value="Assigned">Assigned</option>
              <option value="On Mission">On Mission</option>
              <option value="Unavailable">Unavailable</option>
            </select>
            <button
              type="button"
              onClick={loadDashboard}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        {message && (
          <div className="px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
            {message}
          </div>
        )}
        {error && (
          <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {/* Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 uppercase">Assigned</p>
              <ClipboardList className="w-4 h-4 text-slate-400" />
            </div>
            <p className="text-2xl font-bold text-slate-900 mt-1.5">{stats.totalAssigned ?? 0}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 uppercase">Active Mission</p>
              <Radio className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-bold text-amber-600 mt-1.5">{stats.activeCount ?? 0}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 uppercase">Priority (High/Crit)</p>
              <AlertTriangle className="w-4 h-4 text-red-500" />
            </div>
            <p className="text-2xl font-bold text-red-600 mt-1.5">{stats.priorityCount ?? 0}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500 uppercase">Completed</p>
              <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="text-2xl font-bold text-emerald-600 mt-1.5">{stats.completedCount ?? 0}</p>
          </div>
        </div>

        {/* Active Mission Overview */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-slate-900">Active Mission Overview</h3>
            <Link
              to="/responder/active-mission"
              className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 hover:text-slate-900"
            >
              Open Mission Console <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Loading active mission...</p>
          ) : !activeMission ? (
            <div className="py-4 text-sm text-slate-500 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <span>No active mission is currently underway.</span>
              <Link
                to="/responder/assignments"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg self-start"
              >
                View My Assignments
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-sm bg-slate-50 border border-slate-200 rounded-lg p-4">
              <div>
                <p className="text-xs text-slate-500">Incident</p>
                <p className="font-semibold text-slate-900 mt-0.5">{activeMission.incidentId?.type}</p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Severity</p>
                <div className="mt-1">
                  <StatusBadge value={activeMission.incidentId?.severity} kind="severity" />
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500">Mission Status</p>
                <div className="mt-1">
                  <StatusBadge value={activeMission.status} />
                </div>
              </div>
              <div>
                <p className="text-xs text-slate-500">Location</p>
                <p className="text-xs text-slate-700 mt-1">
                  {activeMission.incidentId?.locationName ||
                    (activeMission.incidentId?.location?.coordinates?.length === 2
                      ? `${activeMission.incidentId.location.coordinates[1].toFixed(4)}, ${activeMission.incidentId.location.coordinates[0].toFixed(4)}`
                      : 'Location unavailable')}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Recent Assignments & Operational Notifications */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-sm font-semibold text-slate-900">Recent Assignments</h3>
              <Link to="/responder/assignments" className="text-xs font-medium text-slate-600 hover:text-slate-900 underline">
                View all
              </Link>
            </div>
            {recentAssignments.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">
                No missions are currently assigned.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {recentAssignments.map((a) => (
                  <div key={a._id} className="px-6 py-3.5 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-slate-900">{a.incidentId?.type || 'Incident'}</p>
                      <p className="text-xs text-slate-500">
                        {a.createdAt ? new Date(a.createdAt).toLocaleString() : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <StatusBadge value={a.incidentId?.severity} kind="severity" />
                      <StatusBadge value={a.status} />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center gap-2">
              <Bell className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-semibold text-slate-900">Recent Operational Alerts</h3>
            </div>
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500">No recent alerts.</div>
            ) : (
              <div className="divide-y divide-slate-100">
                {notifications.slice(0, 5).map((n) => (
                  <div key={n._id} className="px-6 py-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900">{n.title}</p>
                      <span className="text-[11px] text-slate-400 shrink-0">
                        {n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-0.5">{n.message}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </ResponderLayout>
  );
}
