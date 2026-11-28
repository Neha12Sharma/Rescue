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
          <p className="text-sm text-slate-300">
            Operational overview synced with emergency dispatch.
          </p>
          <button
            type="button"
            onClick={loadDashboard}
            className="inline-flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-3.5 py-2 rounded-lg transition-colors"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="bg-red-950/60 border border-red-800 text-red-200 rounded-xl px-4 py-3 text-sm">
            {error}
          </div>
        )}

        {/* White Statistic Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white text-slate-900 rounded-xl p-5 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Active Emergency Alerts
              </span>
              <span className="w-8 h-8 rounded-lg bg-red-50 flex items-center justify-center">
                <BellRing className="w-4 h-4 text-red-600" />
              </span>
            </div>
            <p className="text-3xl font-bold text-red-600 mt-3">
              {loading ? '—' : stats.activeAlerts}
            </p>
          </div>

          <div className="bg-white text-slate-900 rounded-xl p-5 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Expected Patients
              </span>
              <span className="w-8 h-8 rounded-lg bg-orange-50 flex items-center justify-center">
                <Users className="w-4 h-4 text-orange-600" />
              </span>
            </div>
            <p className="text-3xl font-bold text-orange-600 mt-3">
              {loading ? '—' : stats.expectedPatients}
            </p>
          </div>

          <div className="bg-white text-slate-900 rounded-xl p-5 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Available Beds
              </span>
              <span className="w-8 h-8 rounded-lg bg-emerald-50 flex items-center justify-center">
                <BedDouble className="w-4 h-4 text-emerald-600" />
              </span>
            </div>
            <p className="text-3xl font-bold text-emerald-600 mt-3">
              {loading ? '—' : stats.availableBeds}
            </p>
          </div>

          <div className="bg-white text-slate-900 rounded-xl p-5 shadow-sm border border-slate-200">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                ICU Availability
              </span>
              <span className="w-8 h-8 rounded-lg bg-blue-50 flex items-center justify-center">
                <Activity className="w-4 h-4 text-blue-600" />
              </span>
            </div>
            <p className="text-3xl font-bold text-blue-600 mt-3">
              {loading ? '—' : stats.availableIcuBeds}
            </p>
          </div>
        </div>

        {/* Inbound Emergency & Casualty Feed */}
        <div className="bg-[#0B1120] border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Ambulance className="w-4 h-4 text-orange-400" />
              <h2 className="text-sm font-semibold text-white">
                Inbound Emergency &amp; Casualty Feed
              </h2>
            </div>
            <Link
              to="/hospital/alerts"
              className="text-xs font-semibold text-blue-400 hover:text-blue-300"
            >
              Manage Alerts &rarr;
            </Link>
          </div>

          {loading ? (
            <div className="p-10 text-center text-sm text-slate-400">
              Loading inbound emergency feed...
            </div>
          ) : inboundFeed.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Ambulance className="w-8 h-8 text-slate-600 mx-auto" />
              <p className="text-sm font-medium text-slate-300">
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
                  <tr className="border-b border-slate-800 bg-slate-900/60 text-xs font-semibold uppercase tracking-wider text-slate-400">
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
                <tbody className="divide-y divide-slate-800 text-sm">
                  {inboundFeed.map((item) => {
                    const inc = item.incidentId;
                    const coords = inc?.location?.coordinates;
                    return (
                      <tr key={item._id} className="hover:bg-slate-900/40">
                        <td className="px-5 py-4 text-xs font-mono text-slate-300">
                          {inc?._id ? inc._id.slice(-6).toUpperCase() : '—'}
                        </td>
                        <td className="px-5 py-4 font-semibold text-white">
                          {inc?.type || 'Emergency'}
                        </td>
                        <td className="px-5 py-4">
                          <StatusBadge value={inc?.severity || 'Low'} kind="severity" />
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-300">
                          {Array.isArray(coords) && coords.length === 2
                            ? `${Number(coords[1]).toFixed(4)}, ${Number(coords[0]).toFixed(4)}`
                            : 'Location unavailable'}
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-300">
                          {item.injuredCount ?? inc?.peopleAffected ?? 0} injured /{' '}
                          <span className="font-semibold text-white">{item.patientCount}</span> expected
                        </td>
                        <td className="px-5 py-4 text-xs text-slate-300">
                          {item.estimatedArrivalTime || 'Pending'}
                        </td>
                        <td className="px-5 py-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-orange-500/15 text-orange-300 border border-orange-500/30">
                            {item.status}
                          </span>
                        </td>
                        <td className="px-5 py-4 text-right">
                          <Link
                            to="/hospital/alerts"
                            className="text-xs font-semibold text-blue-400 hover:text-blue-300 underline"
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
