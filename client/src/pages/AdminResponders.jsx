import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Edit2, Plus, RefreshCw, Search, Trash2, UserPlus, Users, X } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import { getIncidents } from '../services/incidentService';
import {
  assignResponderToIncident,
  createResponder,
  deleteResponder,
  getResponders,
  updateResponder,
} from '../services/adminService';

const ROLE_TYPES = ['Paramedic', 'Firefighter', 'Search & Rescue', 'Police', 'Coordinator', 'Volunteer', 'Other'];
const AVAILABILITY_OPTIONS = ['Available', 'Assigned', 'On Mission', 'Busy', 'On Duty', 'Off Duty', 'Unavailable'];

const EMPTY_FORM = {
  name: '',
  email: '',
  phone: '',
  roleType: 'Search & Rescue',
  unit: '',
  location: '',
  availability: 'Available',
  notes: '',
};

export default function AdminResponders() {
  const { token } = useContext(AuthContext);
  const [responders, setResponders] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [search, setSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [assignTarget, setAssignTarget] = useState(null);
  const [selectedIncidentId, setSelectedIncidentId] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [respData, incData] = await Promise.all([
        getResponders({ search, availability: availabilityFilter, roleType: roleFilter }, token),
        getIncidents(token).catch(() => []),
      ]);
      setResponders(Array.isArray(respData) ? respData : []);
      setIncidents(Array.isArray(incData) ? incData : []);
    } catch {
      setError('Unable to load responders.');
    } finally {
      setLoading(false);
    }
  }, [token, search, availabilityFilter, roleFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (r) => {
    setEditingId(r._id);
    setForm({
      name: r.name || '',
      email: r.email || '',
      phone: r.phone || '',
      roleType: r.roleType || 'Search & Rescue',
      unit: r.unit || '',
      location: r.location || '',
      availability: r.availability || 'Available',
      notes: r.notes || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);
    try {
      if (editingId) {
        await updateResponder(editingId, form, token);
        setMessage('Responder profile updated.');
      } else {
        await createResponder(form, token);
        setMessage('Responder registered.');
      }
      setModalOpen(false);
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save responder.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickAvailability = async (id, availability) => {
    setError('');
    setMessage('');
    try {
      await updateResponder(id, { availability }, token);
      setMessage('Availability updated.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update availability.');
    }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!assignTarget || !selectedIncidentId) return;
    setError('');
    setMessage('');
    try {
      await assignResponderToIncident(selectedIncidentId, assignTarget._id, token);
      setAssignTarget(null);
      setSelectedIncidentId('');
      setMessage('Responder assigned to incident.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Assignment failed.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    setMessage('');
    try {
      await deleteResponder(deleteTarget._id, token);
      setDeleteTarget(null);
      setMessage('Responder removed.');
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete responder.');
    }
  };

  const openIncidents = incidents.filter((i) => i.status !== 'Resolved' && i.status !== 'Closed');

  return (
    <AdminLayout title="Responders">
      <div className="space-y-5">
        {/* Controls */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search responders by name, unit, or location..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="All">Role: All</option>
              {ROLE_TYPES.map((r) => <option key={r} value={r}>{r}</option>)}
            </select>
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="All">Availability: All</option>
              {AVAILABILITY_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadData}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={openAddModal}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
            >
              <Plus className="w-3.5 h-3.5" />
              Register Responder
            </button>
          </div>
        </div>

        {message && (
          <div className="px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
            {message}
          </div>
        )}
        {error && !modalOpen && !assignTarget && (
          <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading responders...</div>
          ) : responders.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Users className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">No responders available.</p>
              <p className="text-xs text-slate-500">Register emergency responders to assign them to active incidents.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3">Responder</th>
                    <th className="px-6 py-3">Role / Unit</th>
                    <th className="px-6 py-3">Contact</th>
                    <th className="px-6 py-3">Availability</th>
                    <th className="px-6 py-3">Assigned Incidents</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {responders.map((r) => (
                    <tr key={r._id} className="hover:bg-slate-50">
                      <td className="px-6 py-3.5 font-medium text-slate-900">
                        <div>{r.name}</div>
                        {r.location && <p className="text-xs text-slate-500 font-normal">{r.location}</p>}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">
                        <div className="font-medium text-slate-800">{r.roleType}</div>
                        {r.unit && <div>{r.unit}</div>}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">
                        <div>{r.phone || '—'}</div>
                        <div className="text-slate-400">{r.email || ''}</div>
                      </td>
                      <td className="px-6 py-3.5">
                        <select
                          value={r.availability}
                          onChange={(e) => handleQuickAvailability(r._id, e.target.value)}
                          className="border border-slate-200 rounded-md px-2 py-1 text-xs bg-white"
                        >
                          {AVAILABILITY_OPTIONS.map((a) => (
                            <option key={a} value={a}>{a}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">
                        {r.assignedIncidents?.length || 0} active
                      </td>
                      <td className="px-6 py-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => {
                            setAssignTarget(r);
                            setSelectedIncidentId('');
                            setError('');
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                        >
                          <UserPlus className="w-3.5 h-3.5" />
                          Assign
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(r)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(r)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:text-red-700"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Add/Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingId ? 'Edit Responder' : 'Register Responder'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && (
              <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}
            <form onSubmit={handleSave} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Role Type</label>
                  <select
                    value={form.roleType}
                    onChange={(e) => setForm({ ...form, roleType: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    {ROLE_TYPES.map((r) => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Availability</label>
                  <select
                    value={form.availability}
                    onChange={(e) => setForm({ ...form, availability: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    {AVAILABILITY_OPTIONS.map((a) => <option key={a} value={a}>{a}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Unit / Team</label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Station / Location</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                >
                  {saving ? 'Saving...' : 'Save Responder'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Assign to Incident Modal */}
      {assignTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">Assign {assignTarget.name}</h3>
              <button type="button" onClick={() => setAssignTarget(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>
            {error && (
              <div className="px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
                {error}
              </div>
            )}
            <form onSubmit={handleAssignSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Select Active Incident</label>
                <select
                  required
                  value={selectedIncidentId}
                  onChange={(e) => setSelectedIncidentId(e.target.value)}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                >
                  <option value="">Choose an incident...</option>
                  {openIncidents.map((inc) => (
                    <option key={inc._id} value={inc._id}>
                      {inc.type} · {inc.severity} ({inc.status})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setAssignTarget(null)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                >
                  Assign Responder
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-sm p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Delete Responder</h3>
            <p className="text-sm text-slate-600">
              Remove <span className="font-semibold">{deleteTarget.name}</span> from the responder directory?
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 hover:bg-red-700 rounded-lg"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  );
}
