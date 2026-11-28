import React, { useContext, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import { getIncidentById, updateIncident } from '../services/incidentService';
import { StatusBadge } from '../components/StatusBadge';

export default function AdminIncidentDetails() {
  const { id } = useParams();
  const { token } = useContext(AuthContext);
  const [incident, setIncident] = useState(null);
  const [status, setStatus] = useState('');
  const [severity, setSeverity] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!token || !id) return;
    getIncidentById(id, token)
      .then((data) => {
        setIncident(data);
        setStatus(data.status || 'Reported');
        setSeverity(data.severity || 'Low');
      })
      .catch(() => setError('Unable to load incident.'));
  }, [id, token]);

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      const updated = await updateIncident(id, { status, severity }, token);
      setIncident(updated);
      setMessage('Incident updated.');
    } catch {
      setError('Failed to update incident.');
    }
  };

  return (
    <AdminLayout title="Incident Details">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link to="/admin/incidents" className="text-xs font-medium text-slate-500 hover:text-slate-900">
            &larr; Back to Incidents
          </Link>
          {incident && (
            <div className="flex items-center gap-2">
              <StatusBadge value={incident.severity} kind="severity" />
              <StatusBadge value={incident.status} />
            </div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
          {!token ? (
            <p className="text-sm text-slate-600">Sign in as an administrator to manage this incident.</p>
          ) : error && !incident ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : !incident ? (
            <p className="text-sm text-slate-500">Loading incident...</p>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5 text-sm">
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">Type</p>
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
                      : '—'}
                  </p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">Reported At</p>
                  <p className="mt-1 text-slate-900">
                    {incident.createdAt ? new Date(incident.createdAt).toLocaleString() : '—'}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs font-medium text-slate-500 uppercase">Description</p>
                  <p className="mt-1 text-slate-700 leading-relaxed">
                    {incident.description || 'No description provided.'}
                  </p>
                </div>
              </div>

              <form onSubmit={handleSave} className="lg:col-span-5 space-y-4 border-t lg:border-t-0 lg:border-l border-slate-200 pt-6 lg:pt-0 lg:pl-8">
                <h2 className="text-sm font-semibold text-slate-900">Update Triage</h2>
                {message && <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 px-3 py-2 rounded-lg">{message}</p>}
                {error && <p className="text-xs text-red-700 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">{error}</p>}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="Reported">Reported</option>
                    <option value="InProgress">InProgress</option>
                    <option value="Resolved">Resolved</option>
                    <option value="Closed">Closed</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Severity</label>
                  <select
                    value={severity}
                    onChange={(e) => setSeverity(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  >
                    <option value="Critical">Critical</option>
                    <option value="High">High</option>
                    <option value="Medium">Medium</option>
                    <option value="Low">Low</option>
                    <option value="Informational">Informational</option>
                  </select>
                </div>
                <button
                  type="submit"
                  className="w-full bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold py-2.5 rounded-lg transition-colors"
                >
                  Save Changes
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
