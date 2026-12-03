import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, ClipboardList, Eye, RefreshCw, Search, X } from 'lucide-react';
import ResponderLayout from '../layouts/ResponderLayout';
import { AuthContext } from '../context/AuthContext';
import {
  getResponderAssignmentById,
  getResponderAssignments,
  getResponderMe,
  respondToAssignment,
} from '../services/responderService';
import { StatusBadge } from '../components/StatusBadge';

const STATUS_FILTERS = ['All', 'Assigned', 'Accepted', 'En Route', 'On Scene', 'In Progress', 'Completed', 'Declined'];
const SEVERITY_FILTERS = ['All', 'Critical', 'High', 'Medium', 'Low'];
const ACTIVE_STATUSES = ['Accepted', 'En Route', 'On Scene', 'In Progress'];

export default function ResponderAssignments() {
  const { token } = useContext(AuthContext);
  const [responder, setResponder] = useState(null);
  const [hasActiveMission, setHasActiveMission] = useState(false);
  const [assignments, setAssignments] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [severityFilter, setSeverityFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [declineTarget, setDeclineTarget] = useState(null);
  const [declineReason, setDeclineReason] = useState('');
  const [detailTarget, setDetailTarget] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [meData, list] = await Promise.all([
        getResponderMe(token),
        getResponderAssignments(
          { search, status: statusFilter, severity: severityFilter },
          token
        ),
      ]);
      setResponder(meData?.responder || null);
      setHasActiveMission(Boolean(meData?.activeMission));
      setAssignments(Array.isArray(list) ? list : []);
    } catch {
      setError('Unable to load assignments.');
    } finally {
      setLoading(false);
    }
  }, [token, search, statusFilter, severityFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAccept = async (id) => {
    if (submitting) return;
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      await respondToAssignment(id, { decision: 'Accept' }, token);
      setMessage('Assignment accepted. Open Active Mission to begin response.');
      setDetailTarget(null);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to accept assignment.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeclineSubmit = async (e) => {
    e.preventDefault();
    if (!declineTarget || !declineReason.trim() || submitting) return;
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      await respondToAssignment(
        declineTarget._id,
        { decision: 'Decline', reason: declineReason.trim() },
        token
      );
      setDeclineTarget(null);
      setDeclineReason('');
      setDetailTarget(null);
      setMessage('Assignment declined and logged.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to decline assignment.');
    } finally {
      setSubmitting(false);
    }
  };

  const openDetails = async (assignmentId) => {
    setDetailLoading(true);
    setError('');
    try {
      const full = await getResponderAssignmentById(assignmentId, token);
      setDetailTarget(full);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load assignment details.');
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <ResponderLayout title="My Assignments" responderInfo={responder}>
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by incident ID, type, or location..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium bg-white"
            >
              {SEVERITY_FILTERS.map((s) => (
                <option key={s} value={s}>Severity: {s}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium bg-white"
            >
              {STATUS_FILTERS.map((s) => (
                <option key={s} value={s}>Status: {s}</option>
              ))}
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

        {message && (
          <div className="px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
            {message}
          </div>
        )}
        {error && !declineTarget && (
          <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading assignments...</div>
          ) : assignments.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <ClipboardList className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">No assignments found.</p>
              <p className="text-xs text-slate-500">Assignments dispatched by the Command Center will appear here.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3">Incident</th>
                    <th className="px-6 py-3">Severity</th>
                    <th className="px-6 py-3">Location</th>
                    <th className="px-6 py-3">Team / Unit</th>
                    <th className="px-6 py-3">Assigned</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {assignments.map((a) => {
                    const inc = a.incidentId || {};
                    const coords =
                      inc.location?.coordinates?.length === 2
                        ? `${inc.location.coordinates[1].toFixed(4)}, ${inc.location.coordinates[0].toFixed(4)}`
                        : 'Location unavailable';
                    return (
                      <tr key={a._id} className="hover:bg-slate-50">
                        <td className="px-6 py-3.5">
                          <div className="font-semibold text-slate-900">{inc.type || 'Incident'}</div>
                          <div className="text-xs text-slate-500 font-mono">
                            ID: {String(inc._id || a._id).slice(-8)}
                          </div>
                        </td>
                        <td className="px-6 py-3.5">
                          <StatusBadge value={inc.severity} kind="severity" />
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-600">
                          {inc.locationName || coords}
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-600">
                          {responder?.unit || responder?.roleType || 'Field Unit'}
                        </td>
                        <td className="px-6 py-3.5 text-xs text-slate-500">
                          {a.createdAt ? new Date(a.createdAt).toLocaleString() : '—'}
                        </td>
                        <td className="px-6 py-3.5">
                          <StatusBadge value={a.status} />
                        </td>
                        <td className="px-6 py-3.5 text-right space-x-2 whitespace-nowrap">
                          {a.status === 'Assigned' && (
                            <>
                              <button
                                type="button"
                                disabled={submitting || hasActiveMission}
                                title={hasActiveMission ? 'Complete active mission before accepting another' : ''}
                                onClick={() => handleAccept(a._id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Accept
                              </button>
                              <button
                                type="button"
                                disabled={submitting}
                                onClick={() => { setDeclineTarget(a); setDeclineReason(''); setError(''); }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-700 border border-red-200 text-xs font-semibold rounded-lg"
                              >
                                <X className="w-3.5 h-3.5" />
                                Decline
                              </button>
                            </>
                          )}
                          {ACTIVE_STATUSES.includes(a.status) && (
                            <Link
                              to="/responder/active-mission"
                              className="inline-flex items-center px-3 py-1.5 bg-slate-900 text-white text-xs font-semibold rounded-lg"
                            >
                              Active Mission
                            </Link>
                          )}
                          <button
                            type="button"
                            disabled={detailLoading}
                            onClick={() => openDetails(a._id)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900 underline"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Details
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

      {/* Decline Reason Modal */}
      {declineTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-md p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Decline Assignment</h3>
            <p className="text-xs text-slate-600">
              Provide a reason for declining <span className="font-semibold">{declineTarget.incidentId?.type}</span>.
            </p>
            {error && (
              <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}
            <form onSubmit={handleDeclineSubmit} className="space-y-4">
              <textarea
                required
                rows={3}
                value={declineReason}
                onChange={(e) => setDeclineReason(e.target.value)}
                placeholder="e.g., Currently out of range or equipment unavailable..."
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setDeclineTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg"
                >
                  {submitting ? 'Declining...' : 'Confirm Decline'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Incident & Assignment Detail Modal */}
      {detailTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-lg max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-mono text-slate-400">
                  Incident ID: {detailTarget.incidentId?._id || detailTarget._id}
                </p>
                <h3 className="text-base font-bold text-slate-900 mt-0.5">
                  {detailTarget.incidentId?.type || 'Incident Details'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex items-center gap-2">
              <StatusBadge value={detailTarget.incidentId?.severity} kind="severity" />
              <StatusBadge value={detailTarget.status} />
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <p className="text-slate-500 uppercase">Location</p>
                <p className="font-medium text-slate-900 mt-0.5">
                  {detailTarget.incidentId?.locationName ||
                    (detailTarget.incidentId?.location?.coordinates?.length === 2
                      ? `${detailTarget.incidentId.location.coordinates[1].toFixed(5)}, ${detailTarget.incidentId.location.coordinates[0].toFixed(5)}`
                      : 'Location unavailable')}
                </p>
              </div>
              <div>
                <p className="text-slate-500 uppercase">People Affected</p>
                <p className="font-medium text-slate-900 mt-0.5">
                  {detailTarget.incidentId?.peopleAffected ?? 0}
                </p>
              </div>
              <div>
                <p className="text-slate-500 uppercase">Assigned Team</p>
                <p className="font-medium text-slate-900 mt-0.5">
                  {responder?.unit || responder?.roleType || 'Field Unit'}
                </p>
              </div>
              <div>
                <p className="text-slate-500 uppercase">Required Equipment</p>
                <p className="font-medium text-slate-900 mt-0.5">
                  {detailTarget.requiredEquipment?.length
                    ? detailTarget.requiredEquipment.join(', ')
                    : 'Standard Field Kit'}
                </p>
              </div>
            </div>

            <div className="text-xs">
              <p className="text-slate-500 uppercase">Reported Situation</p>
              <p className="text-slate-700 mt-1 leading-relaxed">
                {detailTarget.incidentId?.description || 'No description provided.'}
              </p>
            </div>

            {detailTarget.instructions && (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs">
                <p className="font-semibold text-slate-700 uppercase">Mission Instructions</p>
                <p className="text-slate-600 mt-1">{detailTarget.instructions}</p>
              </div>
            )}

            {detailTarget.statusHistory?.length > 0 && (
              <div className="text-xs space-y-2">
                <p className="text-slate-500 uppercase font-semibold">Assignment Timeline</p>
                <div className="space-y-1.5 border-l-2 border-slate-200 pl-3">
                  {[...detailTarget.statusHistory].reverse().map((h, i) => (
                    <div key={i}>
                      <span className="font-semibold text-slate-800">{h.status}</span>
                      {h.note && <span className="text-slate-600"> — {h.note}</span>}
                      <p className="text-slate-400">
                        {h.changedAt ? new Date(h.changedAt).toLocaleString() : ''} · {h.changedBy}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setDetailTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </ResponderLayout>
  );
}
