import React, { useEffect, useState } from 'react';
import OpsLayout from '../layouts/OpsLayout';
import { getIncidents } from '../services/incidentService';

const RESPONDER_NAV = [
  { label: 'Overview', to: '/responder/dashboard' },
  { label: 'Assigned Incident', to: '/responder/assigned' },
  { label: 'Update Status', to: '/responder/status' },
];

export default function AssignedIncident() {
  const [incident, setIncident] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getIncidents()
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        const active = list.find((i) => i.status === 'InProgress' || i.status === 'Reported');
        setIncident(active || null);
      })
      .catch(() => setIncident(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <OpsLayout title="Responder Portal" navItems={RESPONDER_NAV}>
      <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <h1 className="text-lg font-semibold text-white">Assigned Incident</h1>
        {loading ? (
          <p className="text-sm text-slate-400">Loading...</p>
        ) : !incident ? (
          <p className="text-sm text-slate-400">No incident currently assigned.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-slate-400 uppercase">Type</p>
              <p className="text-white font-semibold mt-1">{incident.type}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase">Status</p>
              <p className="text-white mt-1">{incident.status}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase">Severity</p>
              <p className="text-white mt-1">{incident.severity}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase">Coordinates</p>
              <p className="text-white mt-1">
                {incident.location?.coordinates
                  ? `${incident.location.coordinates[1]}, ${incident.location.coordinates[0]}`
                  : '—'}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-slate-400 uppercase">Description</p>
              <p className="text-slate-300 mt-1">{incident.description || '—'}</p>
            </div>
          </div>
        )}
      </div>
    </OpsLayout>
  );
}
