import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import OpsLayout from '../layouts/OpsLayout';
import { getIncidents } from '../services/incidentService';

const RESPONDER_NAV = [
  { label: 'Overview', to: '/responder/dashboard' },
  { label: 'Assigned Incident', to: '/responder/assigned' },
  { label: 'Update Status', to: '/responder/status' },
];

export default function ResponderDashboard() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getIncidents()
      .then((data) => setIncidents(Array.isArray(data) ? data : []))
      .catch(() => setIncidents([]))
      .finally(() => setLoading(false));
  }, []);

  const activeIncidents = incidents.filter(
    (i) => i.status === 'Reported' || i.status === 'InProgress'
  );

  return (
    <OpsLayout title="Responder Portal" navItems={RESPONDER_NAV}>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white">Responder Operations</h1>
            <p className="text-sm text-slate-400 mt-1">
              Active field dispatches and status updates.
            </p>
          </div>
          <Link
            to="/responder/status"
            className="inline-flex items-center justify-center bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-4 py-2 rounded-lg transition-colors"
          >
            Update Status
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Active Incidents</p>
            <p className="text-2xl font-bold text-white mt-1">{activeIncidents.length}</p>
          </div>
          <div className="bg-slate-900 border border-slate-800 rounded-xl p-5">
            <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total Incidents</p>
            <p className="text-2xl font-bold text-slate-200 mt-1">{incidents.length}</p>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Dispatch Queue</h2>
            <Link to="/responder/assigned" className="text-xs text-slate-400 hover:text-white">
              Assigned view
            </Link>
          </div>
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-400">Loading dispatches...</div>
          ) : activeIncidents.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              No active incidents in queue.
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {activeIncidents.map((inc) => (
                <div key={inc._id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-white">{inc.type}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      {inc.description || 'No description'}
                    </p>
                  </div>
                  <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-800 text-slate-200 border border-slate-700">
                    {inc.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </OpsLayout>
  );
}
