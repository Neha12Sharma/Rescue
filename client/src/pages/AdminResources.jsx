import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Edit2, Package, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import {
  createResource,
  deleteResource,
  getResources,
  updateResource,
} from '../services/adminService';

const CATEGORIES = [
  'Medical',
  'Rescue Equipment',
  'Vehicle',
  'Shelter',
  'Food & Water',
  'Communication',
  'Other',
];
const STATUSES = ['Available', 'Low Stock', 'Deployed', 'Maintenance', 'Unavailable'];

const EMPTY_FORM = {
  name: '',
  category: 'Medical',
  quantity: 0,
  availableQuantity: 0,
  unit: 'units',
  location: '',
  status: 'Available',
  notes: '',
};

export default function AdminResources() {
  const { token } = useContext(AuthContext);
  const [resources, setResources] = useState([]);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadResources = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getResources(
        { search, category: categoryFilter, status: statusFilter },
        token
      );
      setResources(Array.isArray(data) ? data : []);
    } catch {
      setError('Unable to load resources.');
    } finally {
      setLoading(false);
    }
  }, [token, search, categoryFilter, statusFilter]);

  useEffect(() => {
    loadResources();
  }, [loadResources]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (res) => {
    setEditingId(res._id);
    setForm({
      name: res.name || '',
      category: res.category || 'Other',
      quantity: res.quantity ?? 0,
      availableQuantity: res.availableQuantity ?? 0,
      unit: res.unit || 'units',
      location: res.location || '',
      status: res.status || 'Available',
      notes: res.notes || '',
    });
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    const qty = Number(form.quantity);
    const avail = Number(form.availableQuantity);
    if (qty < 0 || avail < 0) {
      return setError('Quantities cannot be negative.');
    }
    if (avail > qty) {
      return setError('Available quantity cannot exceed total quantity.');
    }
    setSaving(true);
    try {
      const payload = { ...form, quantity: qty, availableQuantity: avail };
      if (editingId) {
        await updateResource(editingId, payload, token);
        setMessage('Resource updated successfully.');
      } else {
        await createResource(payload, token);
        setMessage('Resource registered successfully.');
      }
      setModalOpen(false);
      await loadResources();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save resource.');
    } finally {
      setSaving(false);
    }
  };

  const handleQuickStatus = async (id, nextStatus) => {
    setError('');
    setMessage('');
    try {
      await updateResource(id, { status: nextStatus }, token);
      setMessage('Resource status updated.');
      await loadResources();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    setMessage('');
    try {
      await deleteResource(deleteTarget._id, token);
      setDeleteTarget(null);
      setMessage('Resource deleted.');
      await loadResources();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete resource.');
    }
  };

  return (
    <AdminLayout title="Resources">
      <div className="space-y-5">
        {/* Top Controls */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search resources by name or location..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="All">Category: All</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="All">Status: All</option>
              {STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadResources}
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
              Add Resource
            </button>
          </div>
        </div>

        {message && (
          <div className="px-4 py-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-700">
            {message}
          </div>
        )}
        {error && !modalOpen && (
          <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
            {error}
          </div>
        )}

        {/* Table */}
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading resources...</div>
          ) : resources.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Package className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">No resources registered yet.</p>
              <p className="text-xs text-slate-500">Add emergency supplies, vehicles, or equipment to track inventory.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3">Resource</th>
                    <th className="px-6 py-3">Category</th>
                    <th className="px-6 py-3">Availability</th>
                    <th className="px-6 py-3">Location</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {resources.map((res) => (
                    <tr key={res._id} className="hover:bg-slate-50">
                      <td className="px-6 py-3.5 font-medium text-slate-900">
                        <div>{res.name}</div>
                        {res.notes && <p className="text-xs text-slate-500 truncate max-w-xs">{res.notes}</p>}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">{res.category}</td>
                      <td className="px-6 py-3.5 text-xs font-medium text-slate-900">
                        {res.availableQuantity} / {res.quantity} {res.unit}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">{res.location || '—'}</td>
                      <td className="px-6 py-3.5">
                        <select
                          value={res.status}
                          onChange={(e) => handleQuickStatus(res._id, e.target.value)}
                          className="border border-slate-200 rounded-md px-2 py-1 text-xs bg-white"
                        >
                          {STATUSES.map((s) => (
                            <option key={s} value={s}>{s}</option>
                          ))}
                        </select>
                      </td>
                      <td className="px-6 py-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openEditModal(res)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(res)}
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
                {editingId ? 'Edit Resource' : 'Add Resource'}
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
                <label className="block text-xs font-medium text-slate-700 mb-1">Resource Name *</label>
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
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm({ ...form, category: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={(e) => setForm({ ...form, status: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Total Qty *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.quantity}
                    onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Available Qty *</label>
                  <input
                    type="number"
                    min="0"
                    required
                    value={form.availableQuantity}
                    onChange={(e) => setForm({ ...form, availableQuantity: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Unit</label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Storage / Deployment Location</label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Notes</label>
                <textarea
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save Resource'}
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
            <h3 className="text-base font-bold text-slate-900">Delete Resource</h3>
            <p className="text-sm text-slate-600">
              Are you sure you want to delete <span className="font-semibold">{deleteTarget.name}</span>? This action cannot be undone.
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
