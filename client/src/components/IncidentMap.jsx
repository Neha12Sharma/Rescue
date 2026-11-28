import React from 'react';
import { MapPin } from 'lucide-react';

const STATUS_DOT = {
  Reported: '#dc2626',
  InProgress: '#d97706',
  Resolved: '#059669',
  Closed: '#64748b',
};

function projectPoint(lng, lat) {
  const clampedLng = Math.max(-180, Math.min(180, Number(lng) || 0));
  const clampedLat = Math.max(-90, Math.min(90, Number(lat) || 0));
  const x = ((clampedLng + 180) / 360) * 560 + 20;
  const y = ((90 - clampedLat) / 180) * 220 + 20;
  return { x, y };
}

export default function IncidentMap({ incidents = [] }) {
  const mappable = incidents.filter(
    (inc) =>
      Array.isArray(inc.location?.coordinates) &&
      inc.location.coordinates.length === 2 &&
      Number.isFinite(Number(inc.location.coordinates[0])) &&
      Number.isFinite(Number(inc.location.coordinates[1]))
  );

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <MapPin className="w-4 h-4 text-slate-500" />
          <h2 className="text-sm font-semibold text-slate-900">Incident Map</h2>
        </div>
        <span className="text-xs text-slate-500">
          {mappable.length} {mappable.length === 1 ? 'marker' : 'markers'}
        </span>
      </div>

      {mappable.length === 0 ? (
        <div className="h-56 flex flex-col items-center justify-center text-center px-6 bg-slate-50/60">
          <MapPin className="w-6 h-6 text-slate-300 mb-2" />
          <p className="text-sm font-medium text-slate-600">No incident locations recorded yet.</p>
          <p className="text-xs text-slate-400 mt-1">
            Submitted incidents with coordinates will appear here.
          </p>
        </div>
      ) : (
        <div className="p-4 bg-slate-50">
          <div className="rounded-lg border border-slate-200 bg-white overflow-hidden">
            <svg viewBox="0 0 600 260" className="w-full h-56" role="img" aria-label="Live incident map">
              <defs>
                <pattern id="incGrid" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path d="M 30 0 L 0 0 0 30" fill="none" stroke="#f1f5f9" strokeWidth="1" />
                </pattern>
              </defs>
              <rect width="600" height="260" fill="url(#incGrid)" />
              <line x1="20" y1="130" x2="580" y2="130" stroke="#e2e8f0" strokeDasharray="4 4" />
              <line x1="300" y1="20" x2="300" y2="240" stroke="#e2e8f0" strokeDasharray="4 4" />

              {mappable.map((inc) => {
                const [lng, lat] = inc.location.coordinates;
                const { x, y } = projectPoint(lng, lat);
                const color = STATUS_DOT[inc.status] || '#dc2626';
                return (
                  <g key={inc._id}>
                    <circle cx={x} cy={y} r="12" fill={color} opacity="0.18" />
                    <circle cx={x} cy={y} r="5.5" fill={color} stroke="#ffffff" strokeWidth="1.5" />
                    <title>{`${inc.type} (${inc.status}) — ${lat}, ${lng}`}</title>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>
      )}
    </div>
  );
}
