import React, { useCallback, useContext, useEffect, useState } from 'react';
import { LocateFixed, Navigation, ExternalLink, RefreshCw } from 'lucide-react';
import ResponderLayout from '../layouts/ResponderLayout';
import { AuthContext } from '../context/AuthContext';
import { getResponderAssignments, getResponderMe } from '../services/responderService';
import IncidentMap, { hasValidCoordinates } from '../components/IncidentMap';

export default function ResponderMap() {
  const { token } = useContext(AuthContext);
  const [responder, setResponder] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [gpsStatus, setGpsStatus] = useState('idle'); // idle | granted | denied | unsupported
  const [myCoords, setMyCoords] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [meData, list] = await Promise.all([
        getResponderMe(token),
        getResponderAssignments({}, token),
      ]);
      setResponder(meData?.responder || null);
      setAssignments(Array.isArray(list) ? list : []);
    } catch {
      setError('Unable to load assigned incident locations.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const requestGps = () => {
    if (!navigator.geolocation) {
      setGpsStatus('unsupported');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setMyCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGpsStatus('granted');
      },
      () => {
        setGpsStatus('denied');
      }
    );
  };

  const assignedIncidents = assignments
    .filter((a) => a.status !== 'Declined' && a.incidentId)
    .map((a) => a.incidentId);

  const responderWithGps =
    responder && myCoords
      ? [{ ...responder, coordinates: [myCoords.lng, myCoords.lat] }]
      : [];

  return (
    <ResponderLayout title="Incident Map & Navigation" responderInfo={responder}>
      <div className="space-y-6">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="text-xs text-slate-600">
            {gpsStatus === 'granted' && myCoords ? (
              <span className="text-emerald-700 font-medium">
                GPS Active: {myCoords.lat.toFixed(5)}, {myCoords.lng.toFixed(5)}
              </span>
            ) : gpsStatus === 'denied' ? (
              <span className="text-red-600 font-medium">
                Location permission denied. Enable browser GPS to show your position.
              </span>
            ) : gpsStatus === 'unsupported' ? (
              <span className="text-amber-700 font-medium">
                Geolocation is not supported by this browser.
              </span>
            ) : (
              <span>Click &ldquo;Share My GPS&rdquo; to display your current coordinates on the map.</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={requestGps}
              className="inline-flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              Share My GPS
            </button>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
        </div>

        <IncidentMap
          incidents={assignedIncidents}
          responders={responderWithGps}
          loading={loading}
          error={error}
          onRefresh={loadData}
          incidentLinkPrefix={null}
        />

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="text-sm font-semibold text-slate-900">Assigned Incident Navigation</h2>
          </div>
          {assignedIncidents.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              No assigned incidents to navigate to.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {assignedIncidents.map((inc) => {
                const valid = hasValidCoordinates(inc);
                const lat = valid ? Number(inc.location.coordinates[1]) : null;
                const lng = valid ? Number(inc.location.coordinates[0]) : null;
                return (
                  <div key={inc._id} className="px-6 py-3.5 flex items-center justify-between gap-4 text-xs">
                    <div>
                      <p className="font-semibold text-slate-900 text-sm">{inc.type}</p>
                      {inc.locationName && (
                        <p className="text-slate-700 font-medium">{inc.locationName}</p>
                      )}
                      <p className="text-slate-500">
                        {valid ? `${lat.toFixed(5)}, ${lng.toFixed(5)}` : 'Coordinates unavailable'}
                      </p>
                    </div>
                    {valid ? (
                      <a
                        href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 text-white font-semibold rounded-lg"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        Navigate <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      <span className="text-slate-400 italic">Coordinates unavailable</span>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </ResponderLayout>
  );
}
