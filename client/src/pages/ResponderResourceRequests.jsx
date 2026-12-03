import React, { useCallback, useContext, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Package, RefreshCw, Send } from 'lucide-react';
import ResponderLayout from '../layouts/ResponderLayout';
import { AuthContext } from '../context/AuthContext';
import {
  createResourceRequest,
  getResourceRequests,
  getResponderAssignments,
  getResponderMe,
  updateResourceRequest,
} from '../services/responderService';
import { StatusBadge } from '../components/StatusBadge';

const RESOURCE_TYPES = [
  'Rescue vehicles',
  'Ambulances',
  'Medical equipment',
  'Rescue equipment',
  'Food and water',
  'Protective equipment',
  'Additional personnel',
];

export default function ResponderResourceRequests() {
  const { token } = useContext(AuthContext);
  const [searchParams] = useSearchParams();
  const initialIncidentId = searchParams.get('incidentId') || '';

  const [responder, setResponder] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    incidentId: initialIncidentId,
    resourceType: 'Medical equipment',
    quantity: 1,
    priority: 'High',
    reason: '',
    location: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [meData, assignList, reqList] = await Promise.all([
        getResponderMe(token),
        getResponderAssignments({}, token),
        getResourceRequests(token),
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
      setRequests(Array.isArray(reqList) ? reqList : []);
    } catch {
      setError('Unable to load resource requests.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!form.incidentId) return setError('Select a related incident.');
    setSubmitting(true);
    try {
      await createResourceRequest({ ...form, quantity: Number(form.quantity) }, token);
      setForm((prev) => ({ ...prev, quantity: 1, reason: '', location: '' }));
      setMessage('Resource request submitted to Command Center.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit resource request.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkReceived = async (id) => {
    try {
      await updateResourceRequest(id, { status: 'Received' }, token);
      setMessage('Marked resource as Received.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update request status.');
    }
  };

  return (
    <ResponderLayout title="Resource Requests" responderInfo={responder}>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4 self-start"
        >
          <h2 className="text-sm font-semibold text-slate-900">Request Field Resources</h2>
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
            <label className="block text-xs font-medium text-slate-700 mb-1">Related Incident *</label>
            <select
              required
              value={form.incidentId}
              onChange={(e) => setForm({ ...form, incidentId: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              <option value="">Select incident...</option>
              {assignments.map((a) => (
                <option key={a._id} value={a.incidentId._id}>
                  {a.incidentId.type} ({a.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Resource Type *</label>
            <select
              value={form.resourceType}
              onChange={(e) => setForm({ ...form, resourceType: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
            >
              {RESOURCE_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Quantity *</label>
              <input
                type="number"
                min="1"
                required
                value={form.quantity}
                onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Priority</label>
              <select
                value={form.priority}
                onChange={(e) => setForm({ ...form, priority: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
              >
                <option value="Critical">Critical</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Delivery Location</label>
            <input
              type="text"
              value={form.location}
              onChange={(e) => setForm({ ...form, location: e.target.value })}
              placeholder="Staging point or street address"
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Reason / Justification *</label>
            <textarea
              required
              rows={2}
              value={form.reason}
              onChange={(e) => setForm({ ...form, reason: e.target.value })}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg inline-flex items-center justify-center gap-2"
          >
            <Send className="w-3.5 h-3.5" />
            {submitting ? 'Sending...' : 'Submit Resource Request'}
          </button>
        </form>

        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">Request History</h2>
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
            <div className="p-8 text-center text-sm text-slate-500">Loading requests...</div>
          ) : requests.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Package className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">No resource requests submitted yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {requests.map((r) => (
                <div key={r._id} className="p-5 flex items-start justify-between gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-900 text-sm">
                        {r.resourceType} (x{r.quantity})
                      </span>
                      <StatusBadge value={r.priority} kind="severity" />
                      <StatusBadge value={r.status} />
                    </div>
                    <p className="text-slate-600">{r.reason}</p>
                    <p className="text-slate-400">
                      Incident: {r.incidentId?.type || '—'}
                      {r.location ? ` · Location: ${r.location}` : ''}
                      {r.createdAt ? ` · ${new Date(r.createdAt).toLocaleString()}` : ''}
                    </p>
                    {r.statusHistory?.length > 1 && (
                      <p className="text-slate-500">
                        Latest update: {r.statusHistory[r.statusHistory.length - 1].status}
                        {r.statusHistory[r.statusHistory.length - 1].note
                          ? ` — ${r.statusHistory[r.statusHistory.length - 1].note}`
                          : ''}
                      </p>
                    )}
                  </div>
                  {r.status === 'Dispatched' && (
                    <button
                      type="button"
                      onClick={() => handleMarkReceived(r._id)}
                      className="px-3 py-1.5 bg-emerald-600 text-white font-semibold rounded-lg shrink-0"
                    >
                      Mark Received
                    </button>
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
