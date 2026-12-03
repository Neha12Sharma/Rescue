import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Eye, History, RefreshCw, Search, X } from 'lucide-react';
import ResponderLayout from '../layouts/ResponderLayout';
import { AuthContext } from '../context/AuthContext';
import { getMissionHistory, getResponderMe } from '../services/responderService';
import { StatusBadge } from '../components/StatusBadge';

export default function ResponderHistory() {
  const { token } = useContext(AuthContext);
  const [responder, setResponder] = useState(null);
  const [history, setHistory] = useState([]);
  const [search, setSearch] = useState('');
  const [outcome, setOutcome] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selected, setSelected] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [meData, list] = await Promise.all([
        getResponderMe(token),
        getMissionHistory({ search, outcome }, token),
      ]);
      setResponder(meData?.responder || null);
      setHistory(Array.isArray(list) ? list : []);
    } catch {
      setError('Unable to load mission history.');
    } finally {
      setLoading(false);
    }
  }, [token, search, outcome]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  return (
    <ResponderLayout title="Mission History" responderInfo={responder}>
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by incident ID, type, or final report..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <select
              value={outcome}
              onChange={(e) => setOutcome(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="All">Outcome: All</option>
              <option value="Completed">Completed</option>
              <option value="Declined">Declined</option>
            </select>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50 self-start"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {error && (
          <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading mission history...</div>
          ) : history.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <History className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">No completed or past missions yet.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3">Incident</th>
                    <th className="px-6 py-3">Location</th>
                    <th className="px-6 py-3">Assigned</th>
                    <th className="px-6 py-3">Completed / Closed</th>
                    <th className="px-6 py-3">Outcome</th>
                    <th className="px-6 py-3">Rescued</th>
                    <th className="px-6 py-3">Final Report</th>
                    <th className="px-6 py-3 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {history.map((h) => {
                    const inc = h.incidentId || {};
                    const loc =
                      inc.locationName ||
                      (inc.location?.coordinates?.length === 2
                        ? `${inc.location.coordinates[1].toFixed(4)}, ${inc.location.coordinates[0].toFixed(4)}`
                        : 'Location unavailable');
                    return (
                      <tr key={h._id} className="hover:bg-slate-50">
                        <td className="px-6 py-3.5">
                          <span className="font-semibold text-slate-900">
                            {inc.type || 'Incident'}
                          </span>
                          <p className="text-xs text-slate-500 font-mono">
                            {String(inc._id || h._id).slice(-8)}
                          </p>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-600">{loc}</td>
                        <td className="px-6 py-3.5 text-xs text-slate-500">
                          {h.createdAt ? new Date(h.createdAt).toLocaleString() : '—'}
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-500">
                          {h.completedAt
                            ? new Date(h.completedAt).toLocaleString()
                            : h.declinedAt
                            ? new Date(h.declinedAt).toLocaleString()
                            : '—'}
                        </td>
                        <td className="px-6 py-3.5">
                          <StatusBadge value={h.status} />
                        </td>
                        <td className="px-6 py-3.5 text-xs font-semibold text-slate-900">
                          {h.peopleRescued ?? 0}
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-600 max-w-xs truncate">
                          {h.finalReport || h.declineReason || '—'}
                        </td>
                        <td className="px-6 py-3.5 text-right">
                          <button
                            type="button"
                            onClick={() => setSelected(h)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 underline"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            View
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Mission History Detail Modal */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-lg max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-mono text-slate-400">
                  Incident ID: {selected.incidentId?._id || selected._id}
                </p>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  {selected.incidentId?.type || 'Mission Summary'}
                </h3>
              </div>
              <button type="button" onClick={() => setSelected(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              {selected.incidentId?.severity && (
                <StatusBadge value={selected.incidentId.severity} kind="severity" />
              )}
              <StatusBadge value={selected.status} />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-500 uppercase">Assigned Date</p>
                <p className="font-medium text-slate-900 mt-0.5">
                  {selected.createdAt ? new Date(selected.createdAt).toLocaleString() : '—'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 uppercase">Completion Date</p>
                <p className="font-medium text-slate-900 mt-0.5">
                  {selected.completedAt
                    ? new Date(selected.completedAt).toLocaleString()
                    : selected.declinedAt
                    ? new Date(selected.declinedAt).toLocaleString()
                    : '—'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 uppercase">Location</p>
                <p className="font-medium text-slate-900 mt-0.5">
                  {selected.incidentId?.locationName ||
                    (selected.incidentId?.location?.coordinates?.length === 2
                      ? `${selected.incidentId.location.coordinates[1].toFixed(4)}, ${selected.incidentId.location.coordinates[0].toFixed(4)}`
                      : 'Location unavailable')}
                </p>
              </div>
              <div>
                <p className="text-slate-500 uppercase">People Rescued</p>
                <p className="font-semibold text-slate-900 mt-0.5">{selected.peopleRescued ?? 0}</p>
              </div>
            </div>

            <div className="text-xs">
              <p className="text-slate-500 uppercase">
                {selected.status === 'Declined' ? 'Decline Reason' : 'Final Report'}
              </p>
              <p className="text-slate-700 mt-1 whitespace-pre-wrap bg-slate-50 border border-slate-200 rounded-lg p-3">
                {selected.finalReport || selected.declineReason || 'No report recorded.'}
              </p>
            </div>

            {selected.statusHistory?.length > 0 && (
              <div className="text-xs space-y-2">
                <p className="text-slate-500 uppercase font-semibold">Mission Timeline</p>
                <div className="space-y-1.5 border-l-2 border-slate-200 pl-3">
                  {[...selected.statusHistory].reverse().map((st, idx) => (
                    <div key={idx}>
                      <span className="font-semibold text-slate-800">{st.status}</span>
                      {st.note && <span className="text-slate-600"> — {st.note}</span>}
                      <p className="text-slate-400">
                        {st.changedAt ? new Date(st.changedAt).toLocaleString() : ''} · {st.changedBy}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </ResponderLayout>
  );
}
