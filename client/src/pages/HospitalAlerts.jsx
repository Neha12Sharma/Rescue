import React, { useCallback, useContext, useEffect, useState } from 'react';
import { BellRing, Check, Clock, X } from 'lucide-react';
import HospitalLayout from '../layouts/HospitalLayout';
import { AuthContext } from '../context/AuthContext';
import {
  getHospitalTransfers,
  respondToHospitalTransfer,
  updateHospitalTransferStatus,
} from '../services/hospitalService';
import { StatusBadge } from '../components/StatusBadge';

export default function HospitalAlerts() {
  const { token } = useContext(AuthContext);
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [severityFilter, setSeverityFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');

  const [selectedTransfer, setSelectedTransfer] = useState(null);
  const [declineTarget, setDeclineTarget] = useState(null);
  const [declineReason, setDeclineReason] = useState('');
  const [etaDraft, setEtaDraft] = useState('');
  const [busyId, setBusyId] = useState('');

  const loadTransfers = useCallback(() => {
    setLoading(true);
    setError('');
    getHospitalTransfers(token, { status: statusFilter, severity: severityFilter })
      .then((res) => setTransfers(Array.isArray(res) ? res : []))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load emergency alerts.'))
      .finally(() => setLoading(false));
  }, [token, statusFilter, severityFilter]);

  useEffect(() => {
    loadTransfers();
  }, [loadTransfers]);

  const handleAccept = async (item) => {
    setBusyId(item._id);
    setFeedback('');
    setError('');
    try {
      await respondToHospitalTransfer(item._id, { decision: 'Accepted' }, token);
      setFeedback('Transfer request accepted.');
      loadTransfers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to accept request.');
    } finally {
      setBusyId('');
    }
  };

  const handleDeclineSubmit = async (e) => {
    e.preventDefault();
    if (!declineTarget || !declineReason.trim()) return;
    setBusyId(declineTarget._id);
    setFeedback('');
    setError('');
    try {
      await respondToHospitalTransfer(
        declineTarget._id,
        { decision: 'Declined', reason: declineReason.trim() },
        token
      );
      setDeclineTarget(null);
      setDeclineReason('');
      setFeedback('Transfer request declined.');
      loadTransfers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to decline request.');
    } finally {
      setBusyId('');
    }
  };

  const handleEtaSave = async (item) => {
    if (!etaDraft.trim()) return;
    setBusyId(item._id);
    setFeedback('');
    setError('');
    try {
      await updateHospitalTransferStatus(
        item._id,
        { estimatedArrivalTime: etaDraft.trim() },
        token
      );
      setEtaDraft('');
      setSelectedTransfer(null);
      setFeedback('Expected arrival time updated.');
      loadTransfers();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update ETA.');
    } finally {
      setBusyId('');
    }
  };

  return (
    <HospitalLayout
      title="Incoming Emergency Alerts"
      subtitle="Review medical requirements and respond to incoming patient requests"
    >
      <div className="space-y-6">
        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#0B1120] border border-slate-800 rounded-xl p-4">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={severityFilter}
              onChange={(e) => setSeverityFilter(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-medium text-slate-200"
            >
              <option value="All">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-medium text-slate-200"
            >
              <option value="All">All Statuses</option>
              <option value="Requested">Requested</option>
              <option value="Accepted">Accepted</option>
              <option value="Declined">Declined</option>
              <option value="In Transit">In Transit</option>
              <option value="Arrived">Arrived</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
          <span className="text-xs text-slate-400">{transfers.length} alert(s)</span>
        </div>

        {feedback && (
          <div className="bg-emerald-950/60 border border-emerald-700 text-emerald-200 rounded-xl px-4 py-3 text-sm">
            {feedback}
          </div>
        )}
        {error && (
          <div className="bg-red-950/60 border border-red-800 text-red-200 rounded-xl px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <div className="bg-[#0B1120] border border-slate-800 rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-400">Loading emergency alerts...</div>
          ) : transfers.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <BellRing className="w-7 h-7 text-slate-600 mx-auto" />
              <p className="text-sm font-medium text-slate-300">No incoming emergency alerts</p>
              <p className="text-xs text-slate-500">
                Incoming emergency cases requiring hospital intake will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {transfers.map((item) => {
                const inc = item.incidentId;
                const coords = inc?.location?.coordinates;
                return (
                  <div
                    key={item._id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 hover:bg-slate-900/40"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-xs font-mono text-slate-400">
                          #{inc?._id ? inc._id.slice(-6).toUpperCase() : item._id.slice(-6).toUpperCase()}
                        </span>
                        <span className="text-sm font-bold text-white">
                          {inc?.type || 'Emergency Case'}
                        </span>
                        <StatusBadge value={inc?.severity || 'Low'} kind="severity" />
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-800 text-slate-200 border border-slate-700">
                          {item.status}
                        </span>
                      </div>

                      <div className="text-xs text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
                        <span>
                          Location:{' '}
                          {Array.isArray(coords) && coords.length === 2
                            ? `${Number(coords[1]).toFixed(4)}, ${Number(coords[0]).toFixed(4)}`
                            : 'Unavailable'}
                        </span>
                        <span>Injured: {item.injuredCount ?? inc?.peopleAffected ?? 0}</span>
                        <span>Expected Patients: {item.patientCount}</span>
                        <span>From: {item.sendingAuthority || item.requestedBy?.name || 'Dispatch'}</span>
                        <span>ETA: {item.estimatedArrivalTime || 'Not set'}</span>
                        <span>{new Date(item.createdAt).toLocaleString()}</span>
                      </div>

                      {item.requiredAssistance && (
                        <p className="text-xs text-slate-300">
                          Assistance required: {item.requiredAssistance}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTransfer(item);
                          setEtaDraft(item.estimatedArrivalTime || '');
                        }}
                        className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700"
                      >
                        Review Details
                      </button>

                      {item.status === 'Requested' && (
                        <>
                          <button
                            type="button"
                            disabled={busyId === item._id}
                            onClick={() => handleAccept(item)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-700 text-white disabled:opacity-60"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Accept
                          </button>
                          <button
                            type="button"
                            disabled={busyId === item._id}
                            onClick={() => setDeclineTarget(item)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 hover:bg-red-700 text-white disabled:opacity-60"
                          >
                            <X className="w-3.5 h-3.5" />
                            Decline
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Details & ETA Modal */}
      {selectedTransfer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-white text-slate-900 rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">Emergency Alert Details</h3>
              <button
                type="button"
                onClick={() => setSelectedTransfer(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs space-y-2">
              <p><span className="font-semibold">Emergency Type:</span> {selectedTransfer.incidentId?.type}</p>
              <p><span className="font-semibold">Severity:</span> {selectedTransfer.incidentId?.severity}</p>
              <p><span className="font-semibold">Patient Count:</span> {selectedTransfer.patientCount}</p>
              <p><span className="font-semibold">Condition:</span> {selectedTransfer.patientCondition || 'Not specified'}</p>
              <p><span className="font-semibold">Required Assistance:</span> {selectedTransfer.requiredAssistance || 'Not specified'}</p>
              <p><span className="font-semibold">Incident Notes:</span> {selectedTransfer.incidentId?.description || 'None'}</p>
            </div>

            <div className="space-y-2">
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Clock className="w-3.5 h-3.5" />
                Update Expected Arrival Time (ETA)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={etaDraft}
                  onChange={(e) => setEtaDraft(e.target.value)}
                  placeholder="e.g. 15 mins / 14:30"
                  className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  disabled={busyId === selectedTransfer._id}
                  onClick={() => handleEtaSave(selectedTransfer)}
                  className="bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-lg"
                >
                  Save ETA
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Decline Reason Modal */}
      {declineTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <form
            onSubmit={handleDeclineSubmit}
            className="bg-white text-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl"
          >
            <h3 className="text-lg font-bold">Decline Transfer Request</h3>
            <p className="text-xs text-slate-600">
              Provide a reason so dispatchers can route patients to another facility.
            </p>
            <textarea
              required
              rows={3}
              value={declineReason}
              onChange={(e) => setDeclineReason(e.target.value)}
              placeholder="e.g. ICU at full capacity, trauma bay unavailable..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => {
                  setDeclineTarget(null);
                  setDeclineReason('');
                }}
                className="flex-1 border border-slate-300 text-slate-700 text-sm font-semibold py-2 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={busyId === declineTarget._id}
                className="flex-1 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold py-2 rounded-lg"
              >
                Confirm Decline
              </button>
            </div>
          </form>
        </div>
      )}
    </HospitalLayout>
  );
}
