import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Package, Radio, RefreshCw, UserMinus, UserPlus } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import { getIncidents } from '../services/incidentService';
import {
  allocateResource,
  assignResponderToIncident,
  getResources,
  getResponders,
  removeResponderFromIncident,
} from '../services/adminService';
import { StatusBadge } from '../components/StatusBadge';

export default function AdminDispatch() {
  const { token } = useContext(AuthContext);
  const [incidents, setIncidents] = useState([]);
  const [responders, setResponders] = useState([]);
  const [resources, setResources] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [selectedResponderMap, setSelectedResponderMap] = useState({});
  const [selectedResourceMap, setSelectedResourceMap] = useState({});
  const [resourceQtyMap, setResourceQtyMap] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [incData, respData, resData] = await Promise.all([
        getIncidents(token),
        getResponders({}, token),
        getResources({}, token),
      ]);
      setIncidents(Array.isArray(incData) ? incData : []);
      setResponders(Array.isArray(respData) ? respData : []);
      setResources(Array.isArray(resData) ? resData : []);
    } catch {
      setError('Unable to load dispatch operations data.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeIncidents = incidents.filter((i) => i.status !== 'Closed' && i.status !== 'Resolved');

  const handleAssignResponder = async (incidentId) => {
    const responderId = selectedResponderMap[incidentId];
    if (!responderId) return;
    setMessage('');
    setError('');
    try {
      await assignResponderToIncident(incidentId, responderId, token);
      setMessage('Responder dispatched to incident.');
      setSelectedResponderMap((prev) => ({ ...prev, [incidentId]: '' }));
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to dispatch responder.');
    }
  };

  const handleRemoveResponder = async (incidentId, responderId) => {
    setMessage('');
    setError('');
    try {
      await removeResponderFromIncident(incidentId, responderId, token);
      setMessage('Responder unassigned from mission.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to remove responder.');
    }
  };

  const handleAllocateResource = async (incidentId) => {
    const resourceId = selectedResourceMap[incidentId];
    const quantity = Number(resourceQtyMap[incidentId] || 1);
    if (!resourceId) return;
    setMessage('');
    setError('');
    try {
      await allocateResource(resourceId, { incidentId, quantity }, token);
      setMessage('Resource allocated to incident.');
      setSelectedResourceMap((prev) => ({ ...prev, [incidentId]: '' }));
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to allocate resource.');
    }
  };

  const availableResources = resources.filter((r) => r.availableQuantity > 0);

  return (
    <AdminLayout title="Dispatch & Assignments">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">Active Mission Dispatch</h2>
            <p className="text-xs text-slate-500">
              Assign field responders and allocate equipment to open emergency incidents.
            </p>
          </div>
          <button
            type="button"
            onClick={loadData}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 rounded-lg"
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
            Loading active missions...
          </div>
        ) : activeIncidents.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-2">
            <Radio className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-medium text-slate-700">No active incidents awaiting dispatch.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activeIncidents.map((inc) => {
              const assignedIds = new Set((inc.assignedResponders || []).map((r) => String(r._id)));
              const eligibleResponders = responders.filter(
                (r) =>
                  !assignedIds.has(String(r._id)) &&
                  r.availability !== 'Off Duty' &&
                  r.availability !== 'Unavailable'
              );
              return (
                <div key={inc._id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="text-sm font-bold text-slate-900">{inc.type}</h3>
                        <StatusBadge value={inc.severity} kind="severity" />
                        <StatusBadge value={inc.status} />
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        {inc.description || 'No description'} ·{' '}
                        <Link to={`/admin/incident/${inc._id}`} className="underline text-slate-700">
                          Full Details
                        </Link>
                      </p>
                    </div>
                    <span className="text-xs text-slate-400 font-mono">ID: {inc._id.slice(-8)}</span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {/* Responder Dispatch */}
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-slate-700 uppercase">Responder Assignment</p>
                      <div className="flex gap-2">
                        <select
                          value={selectedResponderMap[inc._id] || ''}
                          onChange={(e) =>
                            setSelectedResponderMap((prev) => ({ ...prev, [inc._id]: e.target.value }))
                          }
                          className="flex-1 border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select responder...</option>
                          {eligibleResponders.map((r) => (
                            <option key={r._id} value={r._id}>
                              {r.name} · {r.roleType} ({r.availability})
                            </option>
                          ))}
                        </select>
                        <button
                          type="button"
                          onClick={() => handleAssignResponder(inc._id)}
                          disabled={!selectedResponderMap[inc._id]}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Dispatch
                        </button>
                      </div>
                      {(inc.assignedResponders || []).length > 0 && (
                        <div className="flex flex-wrap gap-2 pt-1">
                          {inc.assignedResponders.map((resp) => (
                            <span
                              key={resp._id}
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-100 text-xs text-slate-800"
                            >
                              {resp.name}
                              <button
                                type="button"
                                onClick={() => handleRemoveResponder(inc._id, resp._id)}
                                className="text-red-600 hover:text-red-700"
                                title="Remove responder"
                              >
                                <UserMinus className="w-3 h-3" />
                              </button>
                            </span>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Resource Allocation */}
                    <div className="space-y-2.5">
                      <p className="text-xs font-semibold text-slate-700 uppercase">Allocate Resource</p>
                      <div className="flex gap-2">
                        <select
                          value={selectedResourceMap[inc._id] || ''}
                          onChange={(e) =>
                            setSelectedResourceMap((prev) => ({ ...prev, [inc._id]: e.target.value }))
                          }
                          className="flex-1 border border-slate-300 rounded-lg px-3 py-1.5 text-xs bg-white"
                        >
                          <option value="">Select available resource...</option>
                          {availableResources.map((res) => (
                            <option key={res._id} value={res._id}>
                              {res.name} ({res.availableQuantity} {res.unit} avail)
                            </option>
                          ))}
                        </select>
                        <input
                          type="number"
                          min="1"
                          value={resourceQtyMap[inc._id] || 1}
                          onChange={(e) =>
                            setResourceQtyMap((prev) => ({ ...prev, [inc._id]: e.target.value }))
                          }
                          className="w-16 border border-slate-300 rounded-lg px-2 py-1.5 text-xs"
                        />
                        <button
                          type="button"
                          onClick={() => handleAllocateResource(inc._id)}
                          disabled={!selectedResourceMap[inc._id]}
                          className="inline-flex items-center gap-1 px-3 py-1.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg"
                        >
                          <Package className="w-3.5 h-3.5" />
                          Allocate
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </AdminLayout>
  );
}
