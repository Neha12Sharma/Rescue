import React, { useContext, useEffect, useState } from 'react';
import OpsLayout from '../layouts/OpsLayout';
import { AuthContext } from '../context/AuthContext';
import { getIncidents, updateIncident } from '../services/incidentService';

const RESPONDER_NAV = [
  { label: 'Overview', to: '/responder/dashboard' },
  { label: 'Assigned Incident', to: '/responder/assigned' },
  { label: 'Update Status', to: '/responder/status' },
];

export default function ResponseStatusUpdate() {
  const { token } = useContext(AuthContext);
  const [incidents, setIncidents] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [status, setStatus] = useState('InProgress');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getIncidents(token)
      .then((data) => {
        const list = Array.isArray(data) ? data : [];
        setIncidents(list);
        if (list[0]?._id) setSelectedId(list[0]._id);
      })
      .catch(() => setIncidents([]))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    if (!selectedId) return setError('Select an incident.');
    if (!token) return setError('Sign in as a responder or admin to submit status updates.');
    try {
      await updateIncident(selectedId, { status }, token);
      setMessage('Status updated.');
    } catch {
      setError('Failed to update status.');
    }
  };

  return (
    <OpsLayout title="Responder Portal" navItems={RESPONDER_NAV}>
      <div className="max-w-lg bg-slate-900 border border-slate-800 rounded-xl p-6 space-y-4">
        <h1 className="text-lg font-semibold text-white">Update Response Status</h1>
        {loading ? (
          <p className="text-sm text-slate-400">Loading incidents...</p>
        ) : incidents.length === 0 ? (
          <p className="text-sm text-slate-400">No incidents available to update.</p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {message && <p className="text-xs text-emerald-400">{message}</p>}
            {error && <p className="text-xs text-red-400">{error}</p>}
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">Incident</label>
              <select
                value={selectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              >
                {incidents.map((inc) => (
                  <option key={inc._id} value={inc._id}>
                    {inc.type} ({inc.status})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1">New Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white"
              >
                <option value="Reported">Reported</option>
                <option value="InProgress">InProgress</option>
                <option value="Resolved">Resolved</option>
                <option value="Closed">Closed</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full bg-red-600 hover:bg-red-700 text-white text-sm font-semibold py-2.5 rounded-lg transition-colors"
            >
              Update Status
            </button>
          </form>
        )}
      </div>
    </OpsLayout>
  );
}
