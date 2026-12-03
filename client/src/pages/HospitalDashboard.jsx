import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Ambulance, BedDouble, BellRing, RefreshCw, Users } from 'lucide-react';
import HospitalLayout from '../layouts/HospitalLayout';
import { AuthContext } from '../context/AuthContext';
import { getHospitalDashboard } from '../services/hospitalService';
import { StatusBadge } from '../components/StatusBadge';

export default function HospitalDashboard() {
  const { token } = useContext(AuthContext);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(() => {
    setLoading(true);
    setError('');
    getHospitalDashboard(token)
      .then((res) => setData(res))
      .catch((err) => {
        setError(err.response?.data?.message || 'Unable to load hospital dashboard.');
      })
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const stats = data?.stats || {
    activeAlerts: 0,
    expectedPatients: 0,
    availableBeds: 0,
    availableIcuBeds: 0,
  };
  const inboundFeed = data?.inboundFeed || [];

  return (
    <HospitalLayout
      title="Hospital ER Dashboard"
      subtitle="Live emergency intake, bed availability, and inbound casualty feed"
      hospitalName={data?.hospital?.name}
    >
      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            Operational overview synced with emergency dispatch.
          </p>
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-1.5 px-3 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-2.5 text-xs font-medium">
            {error}
          </div>
        )}

        {/* Statistic Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase text-slate-500">
                Active Alerts
              </span>
              <BellRing className="w-4 h-4 text-red-500" />
            </div>
            <p className="text-2xl font-bold text-red-600 mt-1.5">
              {loading ? '—' : stats.activeAlerts}
            </p>
          </div>

          <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase text-slate-500">
                Expected Patients
              </span>
              <Users className="w-4 h-4 text-amber-500" />
            </div>
            <p className="text-2xl font-bold text-amber-600 mt-1.5">
              {loading ? '—' : stats.expectedPatients}
            </p>
          </div>

          <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase text-slate-500">
                Available Beds
              </span>
              <BedDouble className="w-4 h-4 text-emerald-500" />
            </div>
            <p className="text-2xl font-bold text-emerald-600 mt-1.5">
              {loading ? '—' : stats.availableBeds}
            </p>
          </div>

          <div className="bg-white rounded-xl p-5 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase text-slate-500">
                ICU Available
              </span>
              <Activity className="w-4 h-4 text-blue-500" />
            </div>
            <p className="text-2xl font-bold text-blue-600 mt-1.5">
              {loading ? '—' : stats.availableIcuBeds}
            </p>
          </div>
        </div>

        {/* Inbound Emergency & Casualty Feed */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Ambulance className="w-4 h-4 text-red-600" />
              <h2 className="text-sm font-semibold text-slate-900">
                Inbound Emergency &amp; Casualty Feed
              </h2>
            </div>
            <Link
              to="/hospital/alerts"
              className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
            >
              Manage Alerts &rarr;
            </Link>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">
              Loading inbound emergency feed...
            </div>
          ) : inboundFeed.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Ambulance className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">
                No active emergency transports inbound
              </p>
              <p className="text-xs text-slate-500">
                New transfer requests from responders or command will appear here automatically.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3">Incident ID</th>
                    <th className="px-5 py-3">Emergency Type</th>
                    <th className="px-5 py-3">Severity</th>
                    <th className="px-5 py-3">Location</th>
                    <th className="px-5 py-3">Injured / Expected</th>
                    <th className="px-5 py-3">ETA</th>
                    <th className="px-5 py-3">Transfer Status</th>
                    <th className="px-5 py-3 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {inboundFeed.map((item) => {
                    const inc = item.incidentId;
                    const coords = inc?.location?.coordinates;
                    return (
                      <tr key={item._id} className="hover:bg-slate-50">
                        <td className="px-5 py-3.5 text-xs font-mono text-slate-500">
                          {inc?._id ? inc._id.slice(-6).toUpperCase() : '—'}
                        </td>
                        <td className="px-5 py-3.5 font-semibold text-slate-900">
                          {inc?.type || 'Emergency'}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge value={inc?.severity || 'Low'} kind="severity" />
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {Array.isArray(coords) && coords.length === 2
                            ? `${Number(coords[1]).toFixed(4)}, ${Number(coords[0]).toFixed(4)}`
                            : 'Location unavailable'}
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {item.injuredCount ?? inc?.peopleAffected ?? 0} injured /{' '}
                          <span className="font-semibold text-slate-900">{item.patientCount}</span> expected
                        </td>
                        <td className="px-5 py-3.5 text-xs text-slate-600">
                          {item.estimatedArrivalTime || 'Pending'}
                        </td>
                        <td className="px-5 py-3.5">
                          <StatusBadge value={item.status} />
                        </td>
                        <td className="px-5 py-3.5 text-right">
                          <Link
                            to="/hospital/alerts"
                            className="text-xs font-medium text-slate-700 hover:text-slate-900 underline"
                          >
                            View Details
                          </Link>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </HospitalLayout>
  );
}
