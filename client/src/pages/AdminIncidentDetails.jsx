import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Clock,
  FileText,
  MessageSquarePlus,
  UserMinus,
  UserPlus,
} from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import { getIncidentById, updateIncident } from '../services/incidentService';
import {
  addIncidentNote,
  assignResponderToIncident,
  getAdminFieldReports,
  getAdminHospitals,
  getResponders,
  removeResponderFromIncident,
} from '../services/adminService';
import { StatusBadge } from '../components/StatusBadge';
import IncidentMap from '../components/IncidentMap';

const VALID_NEXT_STATUSES = {
  Reported: ['Reported', 'Verified', 'Assigned', 'InProgress', 'Closed'],
  Verified: ['Verified', 'Assigned', 'InProgress', 'Closed'],
  Assigned: ['Assigned', 'InProgress', 'Resolved', 'Closed'],
  InProgress: ['InProgress', 'Resolved', 'Closed'],
  Resolved: ['Resolved', 'Closed', 'InProgress'],
  Closed: ['Closed'],
};

export default function AdminIncidentDetails() {
  const { id } = useParams();
  const { token } = useContext(AuthContext);
  const [incident, setIncident] = useState(null);
  const [responders, setResponders] = useState([]);
  const [hospitals, setHospitals] = useState([]);
  const [fieldReports, setFieldReports] = useState([]);
  const [status, setStatus] = useState('');
  const [severity, setSeverity] = useState('');
  const [assignedHospital, setAssignedHospital] = useState('');
  const [selectedResponder, setSelectedResponder] = useState('');
  const [noteText, setNoteText] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError('');
    try {
      const [inc, respList, hospList, repList] = await Promise.all([
        getIncidentById(id, token),
        getResponders({}, token).catch(() => []),
        getAdminHospitals({}, token).catch(() => []),
        getAdminFieldReports({ incidentId: id }, token).catch(() => []),
      ]);
      setIncident(inc);
      setStatus(inc.status || 'Reported');
      setSeverity(inc.severity || 'Low');
      setAssignedHospital(inc.assignedHospital?._id || '');
      setResponders(Array.isArray(respList) ? respList : []);
      setHospitals(Array.isArray(hospList) ? hospList : []);
      setFieldReports(Array.isArray(repList) ? repList : []);
    } catch {
      setError('Unable to load incident details.');
    } finally {
      setLoading(false);
    }
  }, [id, token]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleSaveTriage = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    setSaving(true);
    try {
      const updated = await updateIncident(
        id,
        { status, severity, assignedHospital: assignedHospital || null },
        token
      );
      setIncident(updated);
      setStatus(updated.status);
      setSeverity(updated.severity);
      setAssignedHospital(updated.assignedHospital?._id || '');
      setMessage('Incident triage and assignment updated.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update incident.');
    } finally {
      setSaving(false);
    }
  };

  const handleAssignResponder = async () => {
    if (!selectedResponder) return;
    setMessage('');
    setError('');
    try {
      const updated = await assignResponderToIncident(id, selectedResponder, token);
      setIncident(updated);
      setStatus(updated.status);
      setSelectedResponder('');
      setMessage('Responder assigned successfully.');
      const respList = await getResponders({}, token).catch(() => []);
      setResponders(Array.isArray(respList) ? respList : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to assign responder.');
    }
  };

  const handleRemoveResponder = async (responderId) => {
    setMessage('');
    setError('');
    try {
      const updated = await removeResponderFromIncident(id, responderId, token);
      setIncident(updated);
      setMessage('Responder removed from incident.');
      const respList = await getResponders({}, token).catch(() => []);
      setResponders(Array.isArray(respList) ? respList : []);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove responder.');
    }
  };

  const handleAddNote = async (e) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    setMessage('');
    setError('');
    try {
      const updated = await addIncidentNote(id, noteText.trim(), token);
      setIncident(updated);
      setNoteText('');
      setMessage('Operational note added.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add note.');
    }
  };

  const allowedStatuses = VALID_NEXT_STATUSES[incident?.status] || [
    'Reported',
    'Verified',
    'Assigned',
    'InProgress',
    'Resolved',
    'Closed',
  ];

  const assignedIds = new Set((incident?.assignedResponders || []).map((r) => String(r._id)));
  const eligibleResponders = responders.filter(
    (r) =>
      !assignedIds.has(String(r._id)) &&
      r.availability !== 'Off Duty' &&
      r.availability !== 'Unavailable'
  );

  return (
    <AdminLayout title="Incident Details">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/admin/incidents"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Incidents
          </Link>
          {incident && (
            <div className="flex items-center gap-2">
              <StatusBadge value={incident.severity} kind="severity" />
              <StatusBadge value={incident.status} />
            </div>
          )}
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
            Loading incident details...
          </div>
        ) : !incident ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 text-center text-sm text-red-600">
            Incident not found.
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Complete Incident & Citizen Info */}
              <div className="lg:col-span-7 space-y-6">
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-5">
                  <div className="flex items-start justify-between border-b border-slate-100 pb-4">
                    <div>
                      <p className="text-xs font-mono text-slate-400">ID: {incident._id}</p>
                      <h2 className="text-lg font-bold text-slate-900 mt-0.5">{incident.type}</h2>
                    </div>
                    <span className="text-xs text-slate-500">
                      {incident.createdAt ? new Date(incident.createdAt).toLocaleString() : '—'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase">People Affected</p>
                      <p className="mt-1 font-semibold text-slate-900">{incident.peopleAffected ?? 0}</p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase">Coordinates</p>
                      <p className="mt-1 text-slate-900">
                        {incident.location?.coordinates?.length === 2
                          ? `${incident.location.coordinates[1]}, ${incident.location.coordinates[0]}`
                          : 'Location unavailable'}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase">Citizen Reporter</p>
                      <p className="mt-1 text-slate-900">
                        {incident.reportedBy?.name || 'Anonymous Citizen'}
                        {incident.reportedBy?.email ? ` (${incident.reportedBy.email})` : ''}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs font-medium text-slate-500 uppercase">Assigned Hospital</p>
                      <p className="mt-1 text-slate-900">
                        {incident.assignedHospital?.name || 'None assigned'}
                      </p>
                    </div>
                    <div className="sm:col-span-2">
                      <p className="text-xs font-medium text-slate-500 uppercase">Description</p>
                      <p className="mt-1 text-slate-700 leading-relaxed">
                        {incident.description || 'No description provided.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Location Map */}
                <IncidentMap incidents={[incident]} loading={false} error="" onRefresh={loadDetails} />

                {/* Operational Notes */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900">Operational Notes</h3>
                  <form onSubmit={handleAddNote} className="flex gap-2">
                    <input
                      type="text"
                      value={noteText}
                      onChange={(e) => setNoteText(e.target.value)}
                      placeholder="Add dispatch or coordination note..."
                      className="flex-1 border border-slate-300 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" />
                      Add Note
                    </button>
                  </form>

                  {(!incident.notes || incident.notes.length === 0) ? (
                    <p className="text-xs text-slate-500">No operational notes recorded yet.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {[...incident.notes].reverse().map((n, idx) => (
                        <div key={n._id || idx} className="py-3 text-sm">
                          <div className="flex items-center justify-between text-xs text-slate-500">
                            <span className="font-medium text-slate-700">
                              {n.authorName || n.authorRole || 'Admin'}
                            </span>
                            <span>{n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}</span>
                          </div>
                          <p className="text-slate-800 mt-1">{n.text}</p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Responder Field Reports */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-500" />
                    <h3 className="text-sm font-semibold text-slate-900">Responder Field Reports</h3>
                  </div>
                  {fieldReports.length === 0 ? (
                    <p className="text-xs text-slate-500">No structured field reports submitted for this incident.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {fieldReports.map((rep) => (
                        <div key={rep._id} className="py-3 space-y-1 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="font-semibold text-slate-900">
                              {rep.reportType} · {rep.responderId?.name || 'Responder'}
                            </span>
                            <span className="text-slate-400">
                              {rep.createdAt ? new Date(rep.createdAt).toLocaleString() : ''}
                            </span>
                          </div>
                          <p className="text-slate-700">{rep.situation}</p>
                          <div className="flex flex-wrap gap-3 text-slate-500">
                            <span>Rescued: {rep.peopleRescued ?? 0}</span>
                            {rep.injuriesObserved && <span>Injuries: {rep.injuriesObserved}</span>}
                            {rep.hazardsIdentified && <span>Hazards: {rep.hazardsIdentified}</span>}
                            {rep.assistanceRequired && <span>Assistance: {rep.assistanceRequired}</span>}
                            {rep.equipmentRequired && <span>Equipment: {rep.equipmentRequired}</span>}
                          </div>
                          {rep.notes && <p className="text-slate-500 italic">Notes: {rep.notes}</p>}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Right Column: Triage, Responder Assignment, Status History */}
              <div className="lg:col-span-5 space-y-6">
                {/* Update Triage & Hospital Coordination */}
                <form
                  onSubmit={handleSaveTriage}
                  className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4"
                >
                  <h3 className="text-sm font-semibold text-slate-900">Triage & Hospital Coordination</h3>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Incident Status (Lifecycle)
                    </label>
                    <select
                      value={status}
                      onChange={(e) => setStatus(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    >
                      {allowedStatuses.map((s) => (
                        <option key={s} value={s}>
                          {s === 'InProgress' ? 'In Progress' : s}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Severity</label>
                    <select
                      value={severity}
                      onChange={(e) => setSeverity(e.target.value)}
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                    >
                      <option value="Critical">Critical</option>
                      <option value="High">High</option>
                      <option value="Medium">Medium</option>
                      <option value="Low">Low</option>
                      <option value="Informational">Informational</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Coordinate Receiving Hospital
                    </label>
                    <div className="relative">
                      <select
                        value={assignedHospital}
                        onChange={(e) => setAssignedHospital(e.target.value)}
                        className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm"
                      >
                        <option value="">No hospital assigned</option>
                        {hospitals.map((h) => (
                          <option key={h._id} value={h._id}>
                            {h.name} ({h.capacity?.availableBeds ?? 0} beds avail)
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="w-full bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold py-2.5 rounded-lg transition-colors"
                  >
                    {saving ? 'Saving...' : 'Save Triage Changes'}
                  </button>
                </form>

                {/* Responder Assignment */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
                  <h3 className="text-sm font-semibold text-slate-900">Assigned Responders</h3>

                  <div className="flex gap-2">
                    <select
                      value={selectedResponder}
                      onChange={(e) => setSelectedResponder(e.target.value)}
                      className="flex-1 bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs"
                    >
                      <option value="">Select available responder...</option>
                      {eligibleResponders.map((r) => (
                        <option key={r._id} value={r._id}>
                          {r.name} · {r.roleType} ({r.availability})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!selectedResponder || incident.status === 'Closed' || incident.status === 'Resolved'}
                      onClick={handleAssignResponder}
                      className="inline-flex items-center gap-1 px-3 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg"
                    >
                      <UserPlus className="w-3.5 h-3.5" />
                      Assign
                    </button>
                  </div>

                  {(!incident.assignedResponders || incident.assignedResponders.length === 0) ? (
                    <p className="text-xs text-slate-500">No responders assigned to this incident.</p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {incident.assignedResponders.map((resp) => (
                        <div key={resp._id} className="py-2.5 flex items-center justify-between gap-2">
                          <div>
                            <p className="text-sm font-medium text-slate-900">{resp.name}</p>
                            <p className="text-xs text-slate-500">
                              {resp.roleType} {resp.unit ? `· ${resp.unit}` : ''}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleRemoveResponder(resp._id)}
                            className="inline-flex items-center gap-1 text-xs text-red-600 hover:text-red-700 font-medium"
                          >
                            <UserMinus className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Status History */}
                <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4">
                  <div className="flex items-center gap-2">
                    <Clock className="w-4 h-4 text-slate-500" />
                    <h3 className="text-sm font-semibold text-slate-900">Status History</h3>
                  </div>

                  {(!incident.statusHistory || incident.statusHistory.length === 0) ? (
                    <p className="text-xs text-slate-500">
                      Reported at {incident.createdAt ? new Date(incident.createdAt).toLocaleString() : '—'}
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {[...incident.statusHistory].reverse().map((h, idx) => (
                        <div key={h._id || idx} className="flex items-start justify-between gap-3 text-xs border-l-2 border-slate-200 pl-3">
                          <div>
                            <p className="font-semibold text-slate-900">
                              {h.status === 'InProgress' ? 'In Progress' : h.status}
                            </p>
                            {h.note && <p className="text-slate-600 mt-0.5">{h.note}</p>}
                            <p className="text-slate-400 mt-0.5">By {h.changedBy || 'System'}</p>
                          </div>
                          <span className="text-slate-400 shrink-0">
                            {h.changedAt ? new Date(h.changedAt).toLocaleString() : ''}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
