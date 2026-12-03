import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { LocateFixed, MapPin, RefreshCw } from 'lucide-react';

const SEVERITY_COLORS = {
  Critical: '#DC2626',
  High: '#EA580C',
  Medium: '#D97706',
  Low: '#16A34A',
  Informational: '#64748B',
};

const SEVERITY_OPTIONS = ['All', 'Critical', 'High', 'Medium', 'Low'];

export function hasValidCoordinates(incident) {
  const coords = incident?.location?.coordinates;
  if (!Array.isArray(coords) || coords.length !== 2) return false;
  if (coords[0] === null || coords[1] === null || coords[0] === '' || coords[1] === '') {
    return false;
  }
  const lng = Number(coords[0]);
  const lat = Number(coords[1]);
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180
  );
}

function MapController({ markers, fitSignal }) {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
    }, 100);
    return () => clearTimeout(timer);
  }, [map]);

  useEffect(() => {
    if (!markers.length) return;
    const bounds = L.latLngBounds(
      markers.map((inc) => [
        Number(inc.location.coordinates[1]),
        Number(inc.location.coordinates[0]),
      ])
    );
    map.fitBounds(bounds, { padding: [36, 36], maxZoom: 13 });
  }, [map, markers, fitSignal]);

  return null;
}

export default function IncidentMap({
  incidents = [],
  responders = [],
  loading = false,
  error = '',
  onRefresh,
  incidentLinkPrefix = '/admin/incident',
}) {
  const [typeFilter, setTypeFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [fitSignal, setFitSignal] = useState(0);

  const incidentTypes = useMemo(() => {
    const set = new Set(incidents.map((inc) => inc.type).filter(Boolean));
    return ['All', ...Array.from(set)];
  }, [incidents]);

  const geolocated = useMemo(
    () => incidents.filter(hasValidCoordinates),
    [incidents]
  );

  const filteredMarkers = useMemo(() => {
    return geolocated.filter((inc) => {
      const matchesType = typeFilter === 'All' || inc.type === typeFilter;
      const matchesSeverity =
        severityFilter === 'All' || inc.severity === severityFilter;
      return matchesType && matchesSeverity;
    });
  }, [geolocated, typeFilter, severityFilter]);

  const missingLocationCount = incidents.length - geolocated.length;

  return (
    <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
      {/* Header & Controls */}
      <div className="px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <MapPin className="w-4 h-4 text-[#DC2626]" />
          <div>
            <h2 className="text-sm font-semibold text-[#111827]">Incident Map</h2>
            <p className="text-xs text-slate-500">
              {filteredMarkers.length} geolocated{' '}
              {filteredMarkers.length === 1 ? 'incident' : 'incidents'}
              {missingLocationCount > 0 &&
                ` · ${missingLocationCount} without location`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter map by incident type"
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#111827]"
          >
            {incidentTypes.map((t) => (
              <option key={t} value={t}>
                {t === 'All' ? 'All Types' : t}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter map by severity"
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#111827]"
          >
            {SEVERITY_OPTIONS.map((sev) => (
              <option key={sev} value={sev}>
                {sev === 'All' ? 'All Severities' : sev}
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={filteredMarkers.length === 0}
            onClick={() => setFitSignal((s) => s + 1)}
            className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 disabled:opacity-50 border border-slate-300 text-slate-700 text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors"
          >
            <LocateFixed className="w-3.5 h-3.5" />
            Fit Markers
          </button>

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 bg-white hover:bg-slate-50 border border-slate-300 text-slate-700 text-xs font-medium px-2.5 py-1.5 rounded-lg transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* Map Body */}
      {error ? (
        <div className="h-72 flex flex-col items-center justify-center text-center px-6 bg-red-50/40">
          <p className="text-sm font-medium text-[#DC2626]">{error}</p>
        </div>
      ) : loading ? (
        <div className="h-72 flex items-center justify-center text-sm text-slate-500 bg-slate-50">
          Loading incident map...
        </div>
      ) : filteredMarkers.length === 0 ? (
        <div className="h-72 flex flex-col items-center justify-center text-center px-6 bg-slate-50/70">
          <MapPin className="w-6 h-6 text-slate-300 mb-2" />
          <p className="text-sm font-medium text-slate-700">
            {geolocated.length === 0
              ? 'No geolocated incidents recorded yet.'
              : 'No geolocated incidents match the selected filters.'}
          </p>
          <p className="text-xs text-slate-400 mt-1">
            Only incidents with valid latitude and longitude are plotted on the map.
          </p>
        </div>
      ) : (
        <div className="h-80 w-full relative z-0">
          <MapContainer
            center={[20.5937, 78.9629]}
            zoom={4}
            zoomControl={true}
            className="h-full w-full"
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapController markers={filteredMarkers} fitSignal={fitSignal} />

            {filteredMarkers.map((inc) => {
              const lat = Number(inc.location.coordinates[1]);
              const lng = Number(inc.location.coordinates[0]);
              const color = SEVERITY_COLORS[inc.severity] || SEVERITY_COLORS.Low;

              return (
                <CircleMarker
                  key={inc._id}
                  center={[lat, lng]}
                  radius={9}
                  pathOptions={{
                    color: '#ffffff',
                    weight: 2,
                    fillColor: color,
                    fillOpacity: 0.9,
                  }}
                >
                  <Popup>
                    <div className="text-xs space-y-1.5 min-w-[180px]">
                      <p className="font-bold text-slate-900 text-sm">{inc.type}</p>
                      <p className="text-slate-500">
                        <span className="font-medium text-slate-700">ID:</span> {inc._id}
                      </p>
                      <p className="text-slate-500">
                        <span className="font-medium text-slate-700">Severity:</span>{' '}
                        {inc.severity || 'Low'}
                      </p>
                      <p className="text-slate-500">
                        <span className="font-medium text-slate-700">Status:</span>{' '}
                        {inc.status || 'Reported'}
                      </p>
                      <p className="text-slate-500">
                        <span className="font-medium text-slate-700">Location:</span>{' '}
                        {lat.toFixed(4)}, {lng.toFixed(4)}
                      </p>
                      {incidentLinkPrefix && (
                        <div className="pt-1">
                          <Link
                            to={`${incidentLinkPrefix}/${inc._id}`}
                            className="inline-block font-semibold text-[#DC2626] hover:underline"
                          >
                            View Incident Details &rarr;
                          </Link>
                        </div>
                      )}
                    </div>
                  </Popup>
                </CircleMarker>
              );
            })}
            {responders
              .filter(
                (r) =>
                  Array.isArray(r.coordinates) &&
                  r.coordinates.length === 2 &&
                  Number.isFinite(Number(r.coordinates[0])) &&
                  Number.isFinite(Number(r.coordinates[1]))
              )
              .map((resp) => {
                const lat = Number(resp.coordinates[1]);
                const lng = Number(resp.coordinates[0]);
                return (
                  <CircleMarker
                    key={`resp-${resp._id}`}
                    center={[lat, lng]}
                    radius={7}
                    pathOptions={{
                      color: '#ffffff',
                      weight: 2,
                      fillColor: '#2563EB',
                      fillOpacity: 0.95,
                    }}
                  >
                    <Popup>
                      <div className="text-xs space-y-1 min-w-[160px]">
                        <p className="font-bold text-slate-900">{resp.name}</p>
                        <p className="text-slate-600">{resp.roleType} {resp.unit ? `· ${resp.unit}` : ''}</p>
                        <p className="text-slate-500">Status: <span className="font-medium text-slate-800">{resp.availability}</span></p>
                        <p className="text-slate-500">{lat.toFixed(4)}, {lng.toFixed(4)}</p>
                      </div>
                    </Popup>
                  </CircleMarker>
                );
              })}
          </MapContainer>
        </div>
      )}

      {/* Severity Legend */}
      <div className="px-6 py-2.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center gap-4 text-xs text-slate-600">
        <span className="font-medium text-slate-700">Severity:</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" /> Critical
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#EA580C]" /> High
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#D97706]" /> Medium
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A]" /> Low
        </span>
      </div>
    </div>
  );
}
