import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Ambulance,
  Check,
  CheckCircle2,
  ExternalLink,
  FileText,
  Navigation,
  Package,
  Radio,
  RefreshCw,
  Save,
  X,
} from 'lucide-react';
import ResponderLayout from '../layouts/ResponderLayout';
import { AuthContext } from '../context/AuthContext';
import {
  createFieldReport,
  dispatchHospitalTransfer,
  getActiveMission,
  getHospitalDirectory,
  getResponderAssignments,
  getResponderMe,
  respondToAssignment,
  updateAssignmentStatus,
  updateMissionProgress,
} from '../services/responderService';
import { StatusBadge } from '../components/StatusBadge';

const NEXT_STEP = {
  Accepted: { next: 'En Route', label: 'Start Response (En Route)' },
  'En Route': { next: 'On Scene', label: 'Mark Arrived On Scene' },
  'On Scene': { next: 'In Progress', label: 'Start Operation (In Progress)' },
  'In Progress': { next: 'Completed', label: 'Mark Operation Completed' },
};

export default function ResponderActiveMission() {
  const { token } = useContext(AuthContext);
  const [responder, setResponder] = useState(null);
  const [mission, setMission] = useState(null);
  const [pendingAssignments, setPendingAssignments] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [progressNote, setProgressNote] = useState('');
  const [rescueCount, setRescueCount] = useState(0);

  const [completeModal, setCompleteModal] = useState(false);
  const [peopleRescued, setPeopleRescued] = useState(0);
  const [finalReport, setFinalReport] = useState('');

  const [hazardModal, setHazardModal] = useState(false);
  const [hazardType, setHazardType] = useState('Safety Hazard');
  const [hazardText, setHazardText] = useState('');

  const [transferModal, setTransferModal] = useState(false);
  const [transferForm, setTransferForm] = useState({
    hospitalId: '',
    patientCount: 1,
    patientCondition: '',
    estimatedArrivalTime: '15 mins',
    requiredAssistance: '',
  });

  const loadMission = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [meData, active, pendingList, hospDir] = await Promise.all([
        getResponderMe(token),
        getActiveMission(token),
        getResponderAssignments({ status: 'Assigned' }, token).catch(() => []),
        getHospitalDirectory().catch(() => []),
      ]);
      setResponder(meData?.responder || null);
      setMission(active || null);
      if (active) {
        setRescueCount(active.peopleRescued ?? 0);
        setPeopleRescued(active.peopleRescued ?? 0);
      }
      setPendingAssignments(Array.isArray(pendingList) ? pendingList : []);
      setHospitals(Array.isArray(hospDir) ? hospDir : []);
    } catch {
      setError('Unable to load active mission.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadMission();
  }, [loadMission]);

  const handleAcceptPending = async (assignmentId) => {
    if (submitting) return;
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      await respondToAssignment(assignmentId, { decision: 'Accept' }, token);
      setMessage('Mission accepted. Ready to start response.');
      await loadMission();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to accept mission.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdvanceStatus = async (nextStatus) => {
    if (!mission || submitting) return;
    if (nextStatus === 'Completed' && !finalReport.trim()) {
      setError('Final field summary is required before marking operation completed.');
      return;
    }
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      const payload = { status: nextStatus, note: progressNote.trim() };
      if (nextStatus === 'Completed') {
        payload.peopleRescued = Number(peopleRescued) || 0;
        payload.finalReport = finalReport.trim();
      }
      await updateAssignmentStatus(mission._id, payload, token);
      setProgressNote('');
      setCompleteModal(false);
      setMessage(`Mission status updated to ${nextStatus}.`);
      await loadMission();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update mission status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRescueProgress = async () => {
    if (!mission || submitting) return;
    if (!progressNote.trim()) {
      setError('Enter a rescue progress note before saving an update.');
      return;
    }
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      await updateMissionProgress(
        mission._id,
        { peopleRescued: Number(rescueCount) || 0, note: progressNote.trim() },
        token
      );
      setProgressNote('');
      setMessage('Rescue progress updated and synced with Command Center.');
      await loadMission();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save rescue progress.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleHazardSubmit = async (e) => {
    e.preventDefault();
    if (!mission?.incidentId?._id || !hazardText.trim() || submitting) return;
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      await createFieldReport(
        {
          incidentId: mission.incidentId._id,
          reportType: hazardType,
          situation: hazardText.trim(),
          hazardsIdentified: hazardType === 'Safety Hazard' ? hazardText.trim() : '',
        },
        token
      );
      setHazardModal(false);
      setHazardText('');
      setMessage(`${hazardType} reported to Command Center.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleTransferSubmit = async (e) => {
    e.preventDefault();
    if (!mission?.incidentId?._id || !transferForm.hospitalId || submitting) return;
    setError('');
    setMessage('');
    setSubmitting(true);
    try {
      await dispatchHospitalTransfer(
        {
          hospitalId: transferForm.hospitalId,
          incidentId: mission.incidentId._id,
          patientCount: Number(transferForm.patientCount) || 1,
          patientCondition: transferForm.patientCondition,
          estimatedArrivalTime: transferForm.estimatedArrivalTime,
          requiredAssistance: transferForm.requiredAssistance,
          sendingAuthority: responder?.name || 'Field Responder',
        },
        token
      );
      setTransferModal(false);
      setTransferForm({
        hospitalId: '',
        patientCount: 1,
        patientCondition: '',
        estimatedArrivalTime: '15 mins',
        requiredAssistance: '',
      });
      setMessage('Patient transfer request dispatched to Hospital Portal.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to dispatch hospital transfer.');
    } finally {
      setSubmitting(false);
    }
  };

  const inc = mission?.incidentId;
  const coords = inc?.location?.coordinates?.length === 2 ? inc.location.coordinates : null;
  const nextStep = mission ? NEXT_STEP[mission.status] : null;

  return (
    <ResponderLayout title="Active Mission" responderInfo={responder}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Focused field operations console for your current active assignment.
          </p>
          <button
            type="button"
            onClick={loadMission}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-medium text-slate-700"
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
        {error && (
          <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-slate-500">
            Loading active mission...
          </div>
        ) : !mission || !inc ? (
          <div className="space-y-4">
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <Radio className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-800">No Active Mission Underway</p>
              <p className="text-xs text-slate-500">
                {pendingAssignments.length > 0
                  ? 'You have pending mission assignments below. Accept one to begin field response.'
                  : 'Accept an assigned incident in My Assignments to begin a field mission.'}
              </p>
              <Link
                to="/responder/assignments"
                className="inline-flex items-center px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg"
              >
                Go to My Assignments
              </Link>
            </div>

            {pendingAssignments.length > 0 && (
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Pending Assignments Ready to Accept</h3>
                <div className="divide-y divide-slate-100">
                  {pendingAssignments.map((p) => (
                    <div key={p._id} className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div className="text-xs space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">{p.incidentId?.type}</span>
                          <StatusBadge value={p.incidentId?.severity} kind="severity" />
                        </div>
                        <p className="text-slate-600">{p.incidentId?.locationName || 'See coordinates in assignments'}</p>
                      </div>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleAcceptPending(p._id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg self-start"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Accept Mission
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Mission Details */}
            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-5">
              <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                <div>
                  <p className="text-xs font-mono text-slate-400">Incident ID: {inc._id}</p>
                  <h2 className="text-xl font-bold text-slate-900 mt-0.5">{inc.type}</h2>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge value={inc.severity} kind="severity" />
                  <StatusBadge value={mission.status} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">Location &amp; Coordinates</p>
                  {inc.locationName && (
                    <p className="mt-1 font-medium text-slate-900">{inc.locationName}</p>
                  )}
                  <p className="mt-0.5 text-slate-700 text-xs">
                    {coords ? `${coords[1].toFixed(5)}, ${coords[0].toFixed(5)}` : 'Coordinates unavailable'}
                  </p>
                  {coords && (
                    <a
                      href={`https://www.google.com/maps/dir/?api=1&destination=${coords[1]},${coords[0]}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-blue-600 hover:underline mt-1"
                    >
                      <Navigation className="w-3 h-3" />
                      Open Navigation <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">People Affected</p>
                  <p className="mt-1 font-semibold text-slate-900">{inc.peopleAffected ?? 0}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">Assigned Team / Unit</p>
                  <p className="mt-1 text-slate-900">{responder?.unit || responder?.roleType || 'Field Unit'}</p>
                </div>
                <div>
                  <p className="text-xs font-medium text-slate-500 uppercase">Required Equipment</p>
                  <p className="mt-1 text-slate-900">
                    {mission.requiredEquipment?.length ? mission.requiredEquipment.join(', ') : 'Standard Field Kit'}
                  </p>
                </div>
                <div className="sm:col-span-2">
                  <p className="text-xs font-medium text-slate-500 uppercase">Reported Situation</p>
                  <p className="mt-1 text-slate-700 leading-relaxed">
                    {inc.description || 'No description provided.'}
                  </p>
                </div>
                {mission.instructions && (
                  <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    <p className="text-xs font-semibold text-slate-700 uppercase">Mission Instructions</p>
                    <p className="text-xs text-slate-600 mt-1">{mission.instructions}</p>
                  </div>
                )}
              </div>
            </div>

            {/* Field Actions Panel */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
                <h3 className="text-sm font-semibold text-slate-900">Mission Progress Control</h3>
                {['On Scene', 'In Progress'].includes(mission.status) && (
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      People Rescued / Assisted So Far
                    </label>
                    <input
                      type="number"
                      min="0"
                      value={rescueCount}
                      onChange={(e) => setRescueCount(e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3 py-1.5 text-sm"
                    />
                  </div>
                )}
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Field Progress Note (Optional for transitions, required for progress update)
                  </label>
                  <textarea
                    rows={2}
                    value={progressNote}
                    onChange={(e) => setProgressNote(e.target.value)}
                    placeholder="Add status update or rescue progress..."
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
                  />
                </div>

                {['On Scene', 'In Progress'].includes(mission.status) && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleRescueProgress}
                    className="w-full py-2 px-4 bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Update Rescue Progress
                  </button>
                )}

                {nextStep && (
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() =>
                      nextStep.next === 'Completed'
                        ? setCompleteModal(true)
                        : handleAdvanceStatus(nextStep.next)
                    }
                    className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 disabled:opacity-50 text-white text-sm font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {nextStep.label}
                  </button>
                )}
              </div>

              <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-3">
                <h3 className="text-sm font-semibold text-slate-900">Field Coordination Actions</h3>
                <button
                  type="button"
                  onClick={() => setTransferModal(true)}
                  className="w-full py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2"
                >
                  <Ambulance className="w-4 h-4" />
                  Request Medical Support / Hospital Transfer
                </button>
                <Link
                  to={`/responder/resource-requests?incidentId=${inc._id}`}
                  className="w-full py-2 px-3 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2"
                >
                  <Package className="w-4 h-4" />
                  Request Additional Resources
                </Link>
                <Link
                  to={`/responder/field-reports?incidentId=${inc._id}`}
                  className="w-full py-2 px-3 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-xs font-semibold rounded-lg flex items-center justify-center gap-2"
                >
                  <FileText className="w-4 h-4" />
                  Submit Full Field Report
                </Link>
                <button
                  type="button"
                  onClick={() => { setHazardType('Safety Hazard'); setHazardModal(true); }}
                  className="w-full py-2 px-3 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 text-xs font-semibold rounded-lg flex items-center justify-center gap-2"
                >
                  <AlertTriangle className="w-4 h-4" />
                  Report Hazard or Blocked Access
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Complete Mission Modal */}
      {completeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Complete Operation &amp; Final Report</h3>
              <button type="button" onClick={() => setCompleteModal(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">People Rescued / Assisted</label>
                <input
                  type="number"
                  min="0"
                  value={peopleRescued}
                  onChange={(e) => setPeopleRescued(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Final Field Summary</label>
                <textarea
                  rows={3}
                  required
                  value={finalReport}
                  onChange={(e) => setFinalReport(e.target.value)}
                  placeholder="Summarize operation outcome, rescues, and site clearance..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setCompleteModal(false)} className="px-4 py-2 text-xs font-medium border border-slate-300 rounded-lg">
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => handleAdvanceStatus('Completed')}
                  className="px-4 py-2 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg"
                >
                  {submitting ? 'Completing...' : 'Confirm Completion'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Hazard / Blockage Modal */}
      {hazardModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Report Field Condition</h3>
              <button type="button" onClick={() => setHazardModal(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleHazardSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Condition Type</label>
                <select
                  value={hazardType}
                  onChange={(e) => setHazardType(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="Safety Hazard">Safety Hazard</option>
                  <option value="Access Blockage">Access Blockage</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Details *</label>
                <textarea
                  required
                  rows={3}
                  value={hazardText}
                  onChange={(e) => setHazardText(e.target.value)}
                  placeholder="Describe blocked road, downed power lines, or structural risk..."
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2">
                <button type="button" onClick={() => setHazardModal(false)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="px-4 py-2 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 disabled:opacity-50 rounded-lg">
                  {submitting ? 'Submitting...' : 'Submit Alert'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Hospital Transfer Modal */}
      {transferModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Dispatch Patient Transfer</h3>
              <button type="button" onClick={() => setTransferModal(false)} className="text-slate-400">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleTransferSubmit} className="space-y-3">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Receiving Hospital *</label>
                <select
                  required
                  value={transferForm.hospitalId}
                  onChange={(e) => setTransferForm({ ...transferForm, hospitalId: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="">Select hospital...</option>
                  {hospitals.map((h) => (
                    <option key={h._id} value={h._id}>
                      {h.name} ({h.capacity?.availableBeds ?? 0} beds, {h.capacity?.availableIcuBeds ?? 0} ICU)
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Patient Count *</label>
                  <input
                    type="number"
                    min="1"
                    required
                    value={transferForm.patientCount}
                    onChange={(e) => setTransferForm({ ...transferForm, patientCount: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ETA</label>
                  <input
                    type="text"
                    value={transferForm.estimatedArrivalTime}
                    onChange={(e) => setTransferForm({ ...transferForm, estimatedArrivalTime: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Condition *</label>
                  <input
                    type="text"
                    required
                    value={transferForm.patientCondition}
                    onChange={(e) => setTransferForm({ ...transferForm, patientCondition: e.target.value })}
                    placeholder="e.g. Trauma / Burns"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Assistance Needed</label>
                  <input
                    type="text"
                    value={transferForm.requiredAssistance}
                    onChange={(e) => setTransferForm({ ...transferForm, requiredAssistance: e.target.value })}
                    placeholder="e.g. ICU / Trauma Team"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setTransferModal(false)} className="px-4 py-2 text-xs border border-slate-300 rounded-lg">
                  Cancel
                </button>
                <button type="submit" disabled={submitting} className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg">
                  {submitting ? 'Dispatching...' : 'Dispatch Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </ResponderLayout>
  );
}
