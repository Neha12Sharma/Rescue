import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Calendar, RefreshCw } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import { getAdminAnalytics } from '../services/adminService';

export default function AdminAnalytics() {
  const { token } = useContext(AuthContext);
  const [data, setData] = useState(null);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (startDate) params.startDate = startDate;
      if (endDate) params.endDate = endDate;
      const res = await getAdminAnalytics(params, token);
      setData(res);
    } catch {
      setError('Unable to load analytics from the server.');
    } finally {
      setLoading(false);
    }
  }, [token, startDate, endDate]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  const handleClearFilters = () => {
    setStartDate('');
    setEndDate('');
  };

  const renderBreakdown = (title, obj) => {
    const entries = Object.entries(obj || {});
    const max = entries.reduce((m, [, v]) => Math.max(m, v), 0) || 1;
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
        <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
        {loading ? (
          <p className="text-sm text-slate-500">Loading...</p>
        ) : entries.length === 0 ? (
          <p className="text-sm text-slate-500">No data available for the selected range.</p>
        ) : (
          <div className="space-y-3">
            {entries.map(([key, count]) => (
              <div key={key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-700">
                    {key === 'InProgress' ? 'In Progress' : key}
                  </span>
                  <span className="font-semibold text-slate-900">{count}</span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-slate-800 rounded-full"
                    style={{ width: `${Math.round((count / max) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  return (
    <AdminLayout title="Analytics">
      <div className="space-y-6">
        {/* Date-Range Filter Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <Calendar className="w-4 h-4 text-slate-400" />
              <span>Date Range:</span>
            </div>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-700"
            />
            <span className="text-xs text-slate-400">to</span>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-1.5 text-xs text-slate-700"
            />
            {(startDate || endDate) && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="text-xs font-medium text-slate-600 hover:text-slate-900 underline"
              >
                Clear
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={fetchAnalytics}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 self-start sm:self-auto"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        {/* KPI Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase">Total Incidents</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{data?.totalIncidents ?? 0}</p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase">Resolution Rate</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">
              {data?.resolutionRate !== null && data?.resolutionRate !== undefined
                ? `${data.resolutionRate}%`
                : 'No data'}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase">Avg Resolution Time</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">
              {data?.avgResolutionMinutes !== null && data?.avgResolutionMinutes !== undefined
                ? `${data.avgResolutionMinutes} min`
                : 'Insufficient data'}
            </p>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <p className="text-xs font-medium text-slate-500 uppercase">People Affected</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{data?.totalPeopleAffected ?? 0}</p>
          </div>
        </div>

        {/* Breakdowns */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {renderBreakdown('Incidents by Type', data?.byType)}
          {renderBreakdown('Incidents by Severity', data?.bySeverity)}
          {renderBreakdown('Incidents by Status', data?.byStatus)}
        </div>

        {/* Daily Trend */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">Incident Trends Over Time</h3>
          {loading ? (
            <p className="text-sm text-slate-500">Loading timeline...</p>
          ) : !data?.timeline || data.timeline.length === 0 ? (
            <p className="text-sm text-slate-500">
              Insufficient incident history to display trends.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs font-semibold uppercase text-slate-500">
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Incidents Reported</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.timeline.map((row) => (
                    <tr key={row.date}>
                      <td className="py-2.5 pr-4 font-mono text-xs text-slate-700">{row.date}</td>
                      <td className="py-2.5 pr-4 font-semibold text-slate-900">{row.count}</td>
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
