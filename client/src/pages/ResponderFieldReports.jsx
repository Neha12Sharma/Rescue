import React, { useCallback, useContext, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { FileText, LocateFixed, RefreshCw, Send } from 'lucide-react';
import ResponderLayout from '../layouts/ResponderLayout';
import { AuthContext } from '../context/AuthContext';
import {
  createFieldReport,
  getFieldReports,
  getResponderAssignments,
  getResponderMe,
} from '../services/responderService';

const REPORT_TYPES = [
  'Situation Update',
  'Rescue Update',
  'Medical Assistance Request',
  'Resource Request',
  'Safety Hazard',
  'Access Blockage',
  'Operation Completion',
];

export default function ResponderFieldReports() {
  const { token } = useContext(AuthContext);
  const [searchParams] = useSearchParams();
  const initialIncidentId = searchParams.get('incidentId') || '';

  const [responder, setResponder] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [gpsNotice, setGpsNotice] = useState('');

  const [form, setForm] = useState({
    incidentId: initialIncidentId,
    reportType: 'Situation Update',
    situation: '',
    peopleRescued: 0,
    injuriesObserved: '',
    hazardsIdentified: '',
    assistanceRequired: '',
    equipmentRequired: '',
    notes: '',
    locationAddress: '',
    locationLat: undefined,
    locationLng: undefined,
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [meData, assignList, repList] = await Promise.all([
        getResponderMe(token),
        getResponderAssignments({}, token),
        getFieldReports(token),
      ]);
      setResponder(meData?.responder || null);
      const validAssigns = (Array.isArray(assignList) ? assignList : []).filter(
        (a) => a.status !== 'Declined' && a.incidentId
      );
      setAssignments(validAssigns);
      if (validAssigns[0]?.incidentId?._id) {
        setForm((prev) =>
          prev.incidentId ? prev : { ...prev, incidentId: validAssigns[0].incidentId._id }
        );
      }
      setReports(Array.isArray(repList) ? repList : []);
    } catch {
      setError('Unable to load field reports.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCaptureLocation = () => {
    setGpsNotice('');
    if (!navigator.geolocation) {
      setGpsNotice('Geolocation unsupported by this browser.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setForm((prev) => ({
          ...prev,
          locationLat: pos.coords.latitude,
          locationLng: pos.coords.longitude,
        }));
        setGpsNotice(`Captured GPS: ${pos.coords.latitude.toFixed(5)}, ${pos.coords.longitude.toFixed(5)}`);
      },
      () => setGpsNotice('Location permission denied.')
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitting) return;
    setError('');
    setMessage('');
    if (!form.incidentId) return setError('Select an assigned incident.');
    setSubmitting(true);
    try {
      const payload = {
        incidentId: form.incidentId,
        reportType: form.reportType,
        situation: form.situation,
        peopleRescued: form.peopleRescued,
        injuriesObserved: form.injuriesObserved,
        hazardsIdentified: form.hazardsIdentified,
        assistanceRequired: form.assistanceRequired,
        equipmentRequired: form.equipmentRequired,
        notes: form.notes,
      };
      if (form.locationAddress.trim() || (form.locationLat !== undefined && form.locationLng !== undefined)) {
        payload.location = {
          address: form.locationAddress.trim(),
          ...(form.locationLat !== undefined ? { lat: form.locationLat, lng: form.locationLng } : {}),
        };
      }
      await createFieldReport(payload, token);
      setForm((prev) => ({
        ...prev,
        situation: '',
        peopleRescued: 0,
        injuriesObserved: '',
        hazardsIdentified: '',
        assistanceRequired: '',
        equipmentRequired: '',
        notes: '',
        locationAddress: '',
        locationLat: undefined,
        locationLng: undefined,
      }));
      setGpsNotice('');
      setMessage('Field report submitted and synced with Command Center.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit field report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ResponderLayout title="Field Reports" responderInfo={responder}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Submit Report Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4 self-start"
        >
          <h2 className="text-sm font-semibold text-slate-900">Submit Field Report</h2>

          {message && (
            <div className="px-3 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-700">
              {message}
            </div>
          )}
          {error && (
            <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Incident *</label>
            <select
              required
              value={form.incidentId}
              onChange={(e) => setForm({ ...form, incidentId: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="">Select assigned incident...</option>
              {assignments.map((a) => (
                <option key={a._id} value={a.incidentId._id}>
                  {a.incidentId.type} ({a.status})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Report Type *</label>
              <select
                value={form.reportType}
                onChange={(e) => setForm({ ...form, reportType: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs bg-white"
              >
                {REPORT_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">People Rescued</label>
              <input
                type="number"
                min="0"
                value={form.peopleRescued}
                onChange={(e) => setForm({ ...form, peopleRescued: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Current Situation *</label>
            <textarea
              required
              rows={3}
              value={form.situation}
              onChange={(e) => setForm({ ...form, situation: e.target.value })}
              placeholder="Describe on-scene conditions..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Injuries Observed</label>
              <input
                type="text"
                value={form.injuriesObserved}
                onChange={(e) => setForm({ ...form, injuriesObserved: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Hazards Identified</label>
              <input
                type="text"
                value={form.hazardsIdentified}
                onChange={(e) => setForm({ ...form, hazardsIdentified: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Assistance Required</label>
              <input
                type="text"
                value={form.assistanceRequired}
                onChange={(e) => setForm({ ...form, assistanceRequired: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Equipment Required</label>
              <input
                type="text"
                value={form.equipmentRequired}
                onChange={(e) => setForm({ ...form, equipmentRequired: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Additional Notes</label>
            <textarea
              rows={2}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Optional field notes..."
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-700">Location (Optional)</label>
              <button
                type="button"
                onClick={handleCaptureLocation}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-600 hover:underline"
              >
                <LocateFixed className="w-3 h-3" /> Use Current GPS
              </button>
            </div>
            <input
              type="text"
              value={form.locationAddress}
              onChange={(e) => setForm({ ...form, locationAddress: e.target.value })}
              placeholder="Landmark, sector, or street address"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-xs"
            />
            {gpsNotice && <p className="text-[11px] text-slate-500 mt-1">{gpsNotice}</p>}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-2"
          >
            <Send className="w-3.5 h-3.5" />
            {submitting ? 'Submitting...' : 'Submit Field Report'}
          </button>
        </form>

        {/* Submitted Reports List */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Submitted Field Reports</h2>
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading reports...</div>
          ) : reports.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <FileText className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">No field reports submitted yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {reports.map((rep) => (
                <div key={rep._id} className="p-5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-900 text-sm">
                      {rep.reportType} · {rep.incidentId?.type || 'Incident'}
                    </span>
                    <span className="text-slate-400">
                      {rep.createdAt ? new Date(rep.createdAt).toLocaleString() : ''}
                    </span>
                  </div>
                  <p className="text-slate-700">{rep.situation}</p>
                  <div className="flex flex-wrap gap-3 text-slate-500 pt-1">
                    <span>Rescued: {rep.peopleRescued ?? 0}</span>
                    {rep.injuriesObserved && <span>Injuries: {rep.injuriesObserved}</span>}
                    {rep.hazardsIdentified && <span>Hazards: {rep.hazardsIdentified}</span>}
                    {rep.assistanceRequired && <span>Assistance: {rep.assistanceRequired}</span>}
                    {rep.equipmentRequired && <span>Equipment: {rep.equipmentRequired}</span>}
                  </div>
                  {rep.notes && <p className="text-slate-500 italic">Notes: {rep.notes}</p>}
                  {(rep.location?.address || rep.location?.lat !== undefined) && (
                    <p className="text-slate-400">
                      Location: {rep.location.address || `${rep.location.lat.toFixed(4)}, ${rep.location.lng.toFixed(4)}`}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </ResponderLayout>
  );
}
