import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Ambulance, ArrowRight } from 'lucide-react';
import HospitalLayout from '../layouts/HospitalLayout';
import { AuthContext } from '../context/AuthContext';
import {
  getHospitalTransfers,
  updateHospitalTransferStatus,
} from '../services/hospitalService';

const NEXT_STEP = {
  Accepted: { label: 'Mark In Transit', nextStatus: 'In Transit' },
  'In Transit': { label: 'Mark Arrived', nextStatus: 'Arrived' },
  Arrived: { label: 'Complete Intake', nextStatus: 'Completed' },
};

export default function HospitalTransfers() {
  const { token } = useContext(AuthContext);
  const [transfers, setTransfers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [confirmAction, setConfirmAction] = useState(null);
  const [busy, setBusy] = useState(false);

  const loadTransfers = useCallback(() => {
    setLoading(true);
    setError('');
    getHospitalTransfers(token)
      .then((res) => setTransfers(Array.isArray(res) ? res : []))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load transfer requests.'))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    loadTransfers();
  }, [loadTransfers]);

  const handleConfirmTransition = async () => {
    if (!confirmAction) return;
    setBusy(true);
    setError('');
    setFeedback('');
    try {
      await updateHospitalTransferStatus(
        confirmAction.transfer._id,
        { status: confirmAction.nextStatus },
        token
      );
      setFeedback(`Transfer updated to "${confirmAction.nextStatus}".`);
      setConfirmAction(null);
      loadTransfers();
    } catch (err) {
      setError(err.response?.data?.message || 'Status transition failed.');
      setConfirmAction(null);
    } finally {
      setBusy(false);
    }
  };

  return (
    <HospitalLayout
      title="Patient Transfer Requests"
      subtitle="Manage transfer lifecycle: Requested → Accepted / Declined → In Transit → Arrived → Completed"
    >
      <div className="space-y-6">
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
            <div className="p-10 text-center text-sm text-slate-400">Loading transfers...</div>
          ) : transfers.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <Ambulance className="w-7 h-7 text-slate-600 mx-auto" />
              <p className="text-sm font-medium text-slate-300">No patient transfer requests</p>
              <p className="text-xs text-slate-500">
                Patient transfers assigned to your hospital will appear here.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-800">
              {transfers.map((t) => {
                const action = NEXT_STEP[t.status];
                return (
                  <div
                    key={t._id}
                    className="p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span className="text-xs font-mono text-slate-400">
                          TR-{t._id.slice(-6).toUpperCase()}
                        </span>
                        <span className="text-sm font-semibold text-white">
                          Incident #{t.incidentId?._id ? t.incidentId._id.slice(-6).toUpperCase() : '—'} ({t.incidentId?.type || 'Emergency'})
                        </span>
                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-500/15 text-blue-300 border border-blue-500/30">
                          {t.status}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400 flex flex-wrap gap-x-4 gap-y-1">
                        <span>Patients: {t.patientCount}</span>
                        <span>Condition: {t.patientCondition || 'Not provided'}</span>
                        <span>Sending: {t.sendingAuthority || 'Dispatch'}</span>
                        <span>ETA: {t.estimatedArrivalTime || 'Pending'}</span>
                      </div>
                      {t.requiredFacilities?.length > 0 && (
                        <p className="text-xs text-slate-300">
                          Facilities: {t.requiredFacilities.join(', ')}
                        </p>
                      )}
                    </div>

                    <div className="shrink-0">
                      {action ? (
                        <button
                          type="button"
                          onClick={() =>
                            setConfirmAction({
                              transfer: t,
                              nextStatus: action.nextStatus,
                              label: action.label,
                            })
                          }
                          className="inline-flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold px-4 py-2 rounded-lg transition-colors"
                        >
                          {action.label}
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      ) : (
                        <span className="text-xs text-slate-500">
                          {t.status === 'Requested'
                            ? 'Respond in Incoming Alerts'
                            : 'No further transitions'}
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="bg-white text-slate-900 rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
            <h3 className="text-lg font-bold">Confirm Status Update</h3>
            <p className="text-sm text-slate-600">
              Update transfer{' '}
              <span className="font-mono font-semibold">
                TR-{confirmAction.transfer._id.slice(-6).toUpperCase()}
              </span>{' '}
              from <span className="font-semibold">{confirmAction.transfer.status}</span> to{' '}
              <span className="font-semibold text-blue-600">{confirmAction.nextStatus}</span>?
            </p>
            <div className="flex gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={() => setConfirmAction(null)}
                className="flex-1 border border-slate-300 text-slate-700 text-sm font-semibold py-2 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmTransition}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2 rounded-lg"
              >
                {busy ? 'Updating...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </HospitalLayout>
  );
}
