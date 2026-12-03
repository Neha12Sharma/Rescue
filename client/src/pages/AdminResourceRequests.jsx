import React, { useCallback, useContext, useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  ChevronDown,
  Clock,
  Filter,
  Loader2,
  RefreshCw,
  Search,
  Send,
  Truck,
  X,
  XCircle,
} from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import { getAdminResourceRequests, updateAdminResourceRequest } from '../services/adminService';

// ── helpers ────────────────────────────────────────────────
const STATUSES = ['All', 'Requested', 'Under Review', 'Approved', 'Rejected', 'Dispatched', 'Received'];
const PRIORITIES = ['All', 'Critical', 'High', 'Medium', 'Low'];
const RESOURCE_TYPES = [
  'All',
  'Rescue vehicles',
  'Ambulances',
  'Medical equipment',
  'Rescue equipment',
  'Food and water',
  'Protective equipment',
  'Additional personnel',
];

const ADMIN_TRANSITIONS = {
  Requested: ['Under Review', 'Approved', 'Rejected'],
  'Under Review': ['Approved', 'Rejected'],
  Approved: ['Dispatched'],
  Rejected: [],
  Dispatched: [],
  Received: [],
};

const priorityColor = {
  Critical: 'bg-red-100 text-red-700 border border-red-200',
  High: 'bg-orange-100 text-orange-700 border border-orange-200',
  Medium: 'bg-yellow-100 text-yellow-700 border border-yellow-200',
  Low: 'bg-slate-100 text-slate-600 border border-slate-200',
};

const statusColor = {
  Requested: 'bg-blue-50 text-blue-700 border border-blue-200',
  'Under Review': 'bg-indigo-50 text-indigo-700 border border-indigo-200',
  Approved: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
  Rejected: 'bg-red-50 text-red-700 border border-red-200',
  Dispatched: 'bg-purple-50 text-purple-700 border border-purple-200',
  Received: 'bg-slate-100 text-slate-500 border border-slate-200',
};

const statusIcon = {
  Requested: Clock,
  'Under Review': Loader2,
  Approved: CheckCircle,
  Rejected: XCircle,
  Dispatched: Truck,
  Received: CheckCircle,
};

function fmt(d) {
  if (!d) return '—';
  return new Date(d).toLocaleString('en-IN', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit',
  });
}

// ── Action Modal ───────────────────────────────────────────
function ActionModal({ request, onClose, onSubmit, loading }) {
  const allowedActions = ADMIN_TRANSITIONS[request.status] || [];
  const [action, setAction] = useState(allowedActions[0] || '');
  const [note, setNote] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!action) return;
    onSubmit(request._id, { status: action, note });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="bg-white rounded-xl shadow-xl w-full max-w-md">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
          <h2 className="text-base font-semibold text-slate-900">Update Request Status</h2>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-6 py-4 bg-slate-50 border-b border-slate-100">
          <p className="text-sm font-medium text-slate-800">
            {request.quantity}× {request.resourceType}
          </p>
          <p className="text-xs text-slate-500 mt-0.5">
            By: {request.responderId?.name || 'Unknown'} ·{' '}
            Incident: {request.incidentId?.type || '—'} ({request.incidentId?.severity || '—'})
          </p>
          <p className="text-xs text-slate-600 mt-1 italic">"{request.reason}"</p>
        </div>

        <form onSubmit={handleSubmit} className="px-6 py-5 space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">New Status *</label>
            <div className="grid grid-cols-2 gap-2">
              {allowedActions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setAction(s)}
                  className={`text-xs px-3 py-2 rounded-lg border font-medium transition-colors ${
                    action === s
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-slate-400'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1.5">
              Admin Note <span className="text-slate-400 font-normal">(optional)</span>
            </label>
            <textarea
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Add a note for the responder…"
              className="w-full text-sm border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-slate-900/20 resize-none"
            />
          </div>

          <div className="flex gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 disabled:opacity-60 transition-colors flex items-center justify-center gap-2"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              Update
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ── Detail Drawer ──────────────────────────────────────────
function DetailDrawer({ request, onClose, onAction }) {
  if (!request) return null;
  const StatusIcon = statusIcon[request.status] || Clock;

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/40" onClick={onClose}>
      <div
        className="relative bg-white w-full max-w-sm h-full overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="sticky top-0 bg-white border-b border-slate-100 px-5 py-4 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Request Details</h2>
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-slate-700 rounded">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Status + Priority */}
          <div className="flex items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full ${statusColor[request.status]}`}>
              <StatusIcon className="w-3.5 h-3.5" />
              {request.status}
            </span>
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${priorityColor[request.priority]}`}>
              {request.priority} Priority
            </span>
          </div>

          {/* Resource */}
          <div className="bg-slate-50 rounded-lg p-4">
            <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Requested Resource</p>
            <p className="text-lg font-bold text-slate-900">{request.quantity}×</p>
            <p className="text-sm font-medium text-slate-700">{request.resourceType}</p>
          </div>

          {/* Details */}
          <div className="space-y-3">
            <Row label="Reason" value={request.reason} />
            <Row label="Location" value={request.location || 'Not specified'} />
            <Row label="Requested" value={fmt(request.createdAt)} />
            <Row label="Responder" value={request.responderId?.name || '—'} />
            <Row
              label="Responder Unit"
              value={[request.responderId?.roleType, request.responderId?.unit].filter(Boolean).join(' · ') || '—'}
            />
            <Row label="Incident Type" value={request.incidentId?.type || '—'} />
            <Row label="Incident Severity" value={request.incidentId?.severity || '—'} />
            <Row label="Incident Location" value={request.incidentId?.location || '—'} />
          </div>

          {/* Status History */}
          {request.statusHistory?.length > 0 && (
            <div>
              <p className="text-xs font-medium text-slate-500 uppercase tracking-wider mb-2">Status History</p>
              <ol className="space-y-2">
                {[...request.statusHistory].reverse().map((h, i) => (
                  <li key={i} className="flex gap-2 text-xs">
                    <span className="mt-0.5 w-1.5 h-1.5 rounded-full bg-slate-400 shrink-0 mt-1.5" />
                    <div>
                      <span className="font-medium text-slate-700">{h.status}</span>
                      {h.note && <span className="text-slate-500"> – {h.note}</span>}
                      <p className="text-slate-400">{fmt(h.changedAt)} · {h.changedBy}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {/* Admin Actions */}
          {(ADMIN_TRANSITIONS[request.status] || []).length > 0 && (
            <button
              onClick={() => onAction(request)}
              className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors"
            >
              <Send className="w-4 h-4" />
              Update Status
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex justify-between gap-3 text-sm">
      <span className="text-slate-500 shrink-0">{label}</span>
      <span className="text-slate-800 font-medium text-right">{value}</span>
    </div>
  );
}

// ── Main Page ──────────────────────────────────────────────
export default function AdminResourceRequests() {
  const { token } = useContext(AuthContext);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [priorityFilter, setPriorityFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selected, setSelected] = useState(null);
  const [actionTarget, setActionTarget] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [toast, setToast] = useState('');

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (statusFilter !== 'All') params.status = statusFilter;
      if (priorityFilter !== 'All') params.priority = priorityFilter;
      if (typeFilter !== 'All') params.resourceType = typeFilter;
      if (search.trim()) params.search = search.trim();
      const data = await getAdminResourceRequests(params, token);
      setRequests(data);
    } catch (e) {
      setError(e.response?.data?.message || 'Failed to load resource requests');
    } finally {
      setLoading(false);
    }
  }, [token, statusFilter, priorityFilter, typeFilter, search]);

  useEffect(() => { load(); }, [load]);

  const handleUpdateStatus = async (id, payload) => {
    setActionLoading(true);
    try {
      const updated = await updateAdminResourceRequest(id, payload, token);
      setRequests((prev) => prev.map((r) => (r._id === updated._id ? updated : r)));
      if (selected?._id === updated._id) setSelected(updated);
      setActionTarget(null);
      showToast(`Request marked as "${payload.status}"`);
    } catch (e) {
      showToast(e.response?.data?.message || 'Update failed');
    } finally {
      setActionLoading(false);
    }
  };

  // Summary counts
  const counts = {
    total: requests.length,
    pending: requests.filter((r) => r.status === 'Requested').length,
    review: requests.filter((r) => r.status === 'Under Review').length,
    critical: requests.filter((r) => r.priority === 'Critical').length,
  };

  return (
    <AdminLayout title="Resource Requests">
      {/* Toast */}
      {toast && (
        <div className="fixed top-5 right-5 z-[60] bg-slate-900 text-white text-sm px-4 py-3 rounded-lg shadow-lg animate-fade-in">
          {toast}
        </div>
      )}

      {/* Action Modal */}
      {actionTarget && (
        <ActionModal
          request={actionTarget}
          onClose={() => setActionTarget(null)}
          onSubmit={handleUpdateStatus}
          loading={actionLoading}
        />
      )}

      {/* Detail Drawer */}
      {selected && (
        <DetailDrawer
          request={selected}
          onClose={() => setSelected(null)}
          onAction={(r) => { setActionTarget(r); }}
        />
      )}

      <div className="space-y-6">
        {/* Summary cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          {[
            { label: 'Total Requests', value: counts.total, color: 'text-slate-700', bg: 'bg-white' },
            { label: 'Awaiting Review', value: counts.pending, color: 'text-blue-700', bg: 'bg-blue-50' },
            { label: 'Under Review', value: counts.review, color: 'text-indigo-700', bg: 'bg-indigo-50' },
            { label: 'Critical Priority', value: counts.critical, color: 'text-red-700', bg: 'bg-red-50' },
          ].map((c) => (
            <div key={c.label} className={`${c.bg} border border-slate-200 rounded-xl px-5 py-4`}>
              <p className="text-xs text-slate-500 mb-1">{c.label}</p>
              <p className={`text-2xl font-bold ${c.color}`}>{loading ? '—' : c.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by resource type, responder or reason…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-9 pr-4 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900/20"
            />
          </div>
          <Select label="Status" value={statusFilter} options={STATUSES} onChange={setStatusFilter} />
          <Select label="Priority" value={priorityFilter} options={PRIORITIES} onChange={setPriorityFilter} />
          <Select label="Type" value={typeFilter} options={RESOURCE_TYPES} onChange={setTypeFilter} />
          <button
            onClick={load}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 rounded-lg hover:bg-slate-200 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-4 h-4" /> Refresh
          </button>
        </div>

        {/* Table */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          {error && (
            <div className="flex items-center gap-2 px-6 py-4 text-sm text-red-700 bg-red-50 border-b border-red-100">
              <AlertTriangle className="w-4 h-4 shrink-0" /> {error}
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  {['Resource', 'Qty', 'Priority', 'Responder', 'Incident', 'Requested', 'Status', 'Actions'].map((h) => (
                    <th key={h} className="text-left text-xs font-medium text-slate-500 uppercase tracking-wider px-4 py-3 whitespace-nowrap">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="text-center py-16 text-slate-400">
                      <Loader2 className="w-6 h-6 animate-spin mx-auto mb-2" />
                      Loading requests…
                    </td>
                  </tr>
                ) : requests.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-16 text-slate-400">
                      <Truck className="w-8 h-8 mx-auto mb-2 text-slate-300" />
                      <p className="text-sm font-medium">No resource requests found</p>
                      <p className="text-xs mt-1">Requests submitted by responders will appear here.</p>
                    </td>
                  </tr>
                ) : (
                  requests.map((r) => {
                    const SIcon = statusIcon[r.status] || Clock;
                    return (
                      <tr
                        key={r._id}
                        className="hover:bg-slate-50 cursor-pointer transition-colors"
                        onClick={() => setSelected(r)}
                      >
                        <td className="px-4 py-3 font-medium text-slate-800 whitespace-nowrap max-w-[160px] truncate">
                          {r.resourceType}
                        </td>
                        <td className="px-4 py-3 text-slate-700 font-semibold">{r.quantity}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${priorityColor[r.priority]}`}>
                            {r.priority}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-slate-600 max-w-[120px] truncate">
                          {r.responderId?.name || '—'}
                        </td>
                        <td className="px-4 py-3 text-slate-600 max-w-[120px] truncate">
                          {r.incidentId?.type || '—'}
                          {r.incidentId?.severity && (
                            <span className="text-xs text-slate-400 ml-1">({r.incidentId.severity})</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-slate-500 whitespace-nowrap text-xs">{fmt(r.createdAt)}</td>
                        <td className="px-4 py-3">
                          <span className={`inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full whitespace-nowrap ${statusColor[r.status]}`}>
                            <SIcon className="w-3 h-3" />
                            {r.status}
                          </span>
                        </td>
                        <td className="px-4 py-3" onClick={(e) => e.stopPropagation()}>
                          {(ADMIN_TRANSITIONS[r.status] || []).length > 0 ? (
                            <button
                              onClick={() => setActionTarget(r)}
                              className="flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-white bg-slate-800 rounded-lg hover:bg-slate-700 transition-colors whitespace-nowrap"
                            >
                              <Send className="w-3 h-3" /> Update
                            </button>
                          ) : (
                            <span className="text-xs text-slate-400">Closed</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          {requests.length > 0 && (
            <div className="px-4 py-3 border-t border-slate-100 text-xs text-slate-400">
              Showing {requests.length} request{requests.length !== 1 ? 's' : ''}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}

function Select({ label, value, options, onChange }) {
  return (
    <div className="relative">
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="appearance-none pl-3 pr-8 py-2 text-sm border border-slate-200 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900/20 cursor-pointer"
        aria-label={label}
      >
        {options.map((o) => (
          <option key={o} value={o}>
            {o === 'All' ? `${label}: All` : o}
          </option>
        ))}
      </select>
      <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
    </div>
  );
}
