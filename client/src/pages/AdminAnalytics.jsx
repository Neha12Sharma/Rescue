import React, { useContext, useEffect, useState } from 'react';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import { getIncidents } from '../services/incidentService';

export default function AdminAnalytics() {
  const { token } = useContext(AuthContext);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getIncidents(token)
      .then((data) => setIncidents(Array.isArray(data) ? data : []))
      .catch(() => setIncidents([]))
      .finally(() => setLoading(false));
  }, [token]);

  const byType = incidents.reduce((acc, item) => {
    const key = item.type || 'Other';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  const bySeverity = incidents.reduce((acc, item) => {
    const key = item.severity || 'Low';
    acc[key] = (acc[key] || 0) + 1;
    return acc;
  }, {});

  return (
    <AdminLayout title="Analytics">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Incidents by Type</h2>
          {loading ? (
            <p className="text-sm text-slate-500">Loading analytics...</p>
          ) : Object.keys(byType).length === 0 ? (
            <p className="text-sm text-slate-500">No incident data available yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {Object.entries(byType).map(([type, count]) => (
                <div key={type} className="py-3 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">{type}</span>
                  <span className="font-semibold text-slate-900">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
          <h2 className="text-sm font-semibold text-slate-900">Incidents by Severity</h2>
          {loading ? (
            <p className="text-sm text-slate-500">Loading analytics...</p>
          ) : Object.keys(bySeverity).length === 0 ? (
            <p className="text-sm text-slate-500">No incident data available yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {Object.entries(bySeverity).map(([severity, count]) => (
                <div key={severity} className="py-3 flex items-center justify-between text-sm">
                  <span className="font-medium text-slate-800">{severity}</span>
                  <span className="font-semibold text-slate-900">{count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
