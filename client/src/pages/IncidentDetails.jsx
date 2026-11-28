import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import { getIncidentById } from '../services/incidentService';
import { StatusBadge } from '../components/StatusBadge';

export default function IncidentDetails() {
  const { id } = useParams();
  const [incident, setIncident] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!id) return;
    getIncidentById(id)
      .then((data) => setIncident(data))
      .catch(() => setError('Unable to load incident details.'));
  }, [id]);

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <Link to="/citizen/reports" className="text-xs font-medium text-slate-500 hover:text-slate-900">
              &larr; Back to Reports
            </Link>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 mt-1">
              Incident Details
            </h1>
          </div>
          {incident && (
            <div className="flex items-center gap-2">
              <StatusBadge value={incident.severity} kind="severity" />
              <StatusBadge value={incident.status} />
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          {error ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : !incident ? (
            <p className="text-sm text-slate-500">Loading incident...</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase">Incident Type</p>
                <p className="mt-1 font-semibold text-slate-900">{incident.type}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase">People Affected</p>
                <p className="mt-1 text-slate-900">{incident.peopleAffected ?? 0}</p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase">Coordinates</p>
                <p className="mt-1 text-slate-900">
                  {incident.location?.coordinates
                    ? `${incident.location.coordinates[1]}, ${incident.location.coordinates[0]}`
                    : 'Not provided'}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500 uppercase">Reported At</p>
                <p className="mt-1 text-slate-900">
                  {incident.createdAt ? new Date(incident.createdAt).toLocaleString() : '—'}
                </p>
              </div>
              <div className="md:col-span-2">
                <p className="text-xs font-medium text-slate-500 uppercase">Description</p>
                <p className="mt-1 text-slate-700 leading-relaxed">
                  {incident.description || 'No description provided.'}
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
