import React, { useEffect, useState } from 'react';
import OpsLayout from '../layouts/OpsLayout';
import { getIncidents } from '../services/incidentService';

export default function HospitalDashboard() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getIncidents()
      .then((data) => setIncidents(Array.isArray(data) ? data : []))
      .catch(() => setIncidents([]))
      .finally(() => setLoading(false));
  }, []);

  const incoming = incidents.filter(
    (i) => i.status === 'Reported' || i.status === 'InProgress'
  );

  return (
    <OpsLayout title="Hospital Portal">
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Hospital Intake</h1>
          <p className="text-sm text-slate-400 mt-1">
            Active incidents requiring medical coordination.
          </p>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-800">
            <h2 className="text-sm font-semibold text-white">Incoming Incidents</h2>
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm text-slate-400">Loading...</div>
          ) : incoming.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-400">
              No hospital data available.
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {incoming.map((inc) => (
                <div key={inc._id} className="px-6 py-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="text-sm font-semibold text-white">{inc.type}</p>
                    <p className="text-xs text-slate-400 mt-0.5">
                      People affected: {inc.peopleAffected ?? 0}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-800 text-slate-200 border border-slate-700">
                      {inc.severity}
                    </span>
                    <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                      {inc.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </OpsLayout>
  );
}
