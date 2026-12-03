import React, { useCallback, useContext, useEffect, useState } from 'react';
import { RefreshCw, Users, MapPin } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import { getIncidents } from '../services/incidentService';
import { getResponders } from '../services/adminService';
import IncidentMap, { hasValidCoordinates } from '../components/IncidentMap';

export default function AdminMap() {
  const { token } = useContext(AuthContext);
  const [incidents, setIncidents] = useState([]);
  const [responders, setResponders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadMapData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [incData, respData] = await Promise.all([
        getIncidents(token),
        getResponders({}, token).catch(() => []),
      ]);
      setIncidents(Array.isArray(incData) ? incData : []);
      setResponders(Array.isArray(respData) ? respData : []);
    } catch {
      setError('Unable to load map data.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadMapData();
  }, [loadMapData]);

  const geolocatedIncidents = incidents.filter(hasValidCoordinates).length;
  const geolocatedResponders = responders.filter(
    (r) => Array.isArray(r.coordinates) && r.coordinates.length === 2
  ).length;

  return (
    <AdminLayout title="Live Incident Map">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1">
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
              <p className="text-[11px] font-medium text-slate-500 uppercase">Total Incidents</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">{incidents.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
              <p className="text-[11px] font-medium text-slate-500 uppercase">Mapped Incidents</p>
              <p className="text-lg font-bold text-red-600 mt-0.5">{geolocatedIncidents}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
              <p className="text-[11px] font-medium text-slate-500 uppercase">Total Responders</p>
              <p className="text-lg font-bold text-slate-900 mt-0.5">{responders.length}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-xl px-4 py-3">
              <p className="text-[11px] font-medium text-slate-500 uppercase">Mapped Responders</p>
              <p className="text-lg font-bold text-blue-600 mt-0.5">{geolocatedResponders}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadMapData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 rounded-lg self-start"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh Map
          </button>
        </div>

        <IncidentMap
          incidents={incidents}
          responders={responders}
          loading={loading}
          error={error}
          onRefresh={loadMapData}
        />

        {/* Responder Location Status */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-blue-600" />
              <h2 className="text-sm font-semibold text-slate-900">Responder Locations</h2>
            </div>
            <span className="text-xs text-slate-500">Blue markers indicate responders with GPS coordinates</span>
          </div>
          {responders.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">No responders registered yet.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {responders.map((r) => {
                const hasCoords = Array.isArray(r.coordinates) && r.coordinates.length === 2;
                return (
                  <div key={r._id} className="px-6 py-3 flex items-center justify-between text-xs">
                    <div>
                      <span className="font-semibold text-slate-900">{r.name}</span>
                      <span className="text-slate-500 ml-2">{r.roleType} · {r.availability}</span>
                    </div>
                    <div className="inline-flex items-center gap-1 text-slate-600">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      {hasCoords
                        ? `${Number(r.coordinates[1]).toFixed(4)}, ${Number(r.coordinates[0]).toFixed(4)}`
                        : r.location || 'Location unavailable'}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
