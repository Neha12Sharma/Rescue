import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, FileText } from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { getIncidents } from '../services/incidentService';
import { StatusBadge } from '../components/StatusBadge';

export default function CitizenDashboard() {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getIncidents()
      .then((data) => setIncidents(Array.isArray(data) ? data.slice(0, 5) : []))
      .catch(() => setIncidents([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Citizen Portal
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Submit an emergency report or review incident status.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/citizen/reports"
              className="inline-flex items-center gap-2 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-medium px-4 py-2.5 rounded-lg transition-colors"
            >
              <FileText className="w-4 h-4 text-slate-500" />
              My Reports
            </Link>
            <Link
              to="/citizen/report"
              className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-4 py-2.5 rounded-lg shadow-sm transition-colors"
            >
              <AlertTriangle className="w-4 h-4" />
              Report Emergency
            </Link>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Recent Incidents</h2>
            <Link
              to="/citizen/reports"
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              View all
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {loading ? (
            <div className="px-6 py-10 text-sm text-slate-500 text-center">Loading incidents...</div>
          ) : incidents.length === 0 ? (
            <div className="px-6 py-10 text-sm text-slate-500 text-center">
              No incidents reported yet.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {incidents.map((item) => (
                <Link
                  key={item._id}
                  to={`/incident/${item._id}`}
                  className="px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">{item.type}</p>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {item.description || 'No description provided'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <StatusBadge value={item.severity} kind="severity" />
                    <StatusBadge value={item.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </PublicLayout>
  );
}
