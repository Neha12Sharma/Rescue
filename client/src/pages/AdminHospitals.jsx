import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Building2, Edit2, Eye, Plus, RefreshCw, Search, Trash2, X } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import {
  createAdminHospital,
  deleteAdminHospital,
  getAdminHospitalById,
  getAdminHospitals,
  updateAdminHospital,
} from '../services/adminService';

const EMPTY_FORM = {
  name: '',
  address: '',
  contactNumber: '',
  emergencyContact: '',
  coordinatorName: '',
  totalBeds: 0,
  availableBeds: 0,
  icuBeds: 0,
  availableIcuBeds: 0,
  edCapacity: 0,
};

export default function AdminHospitals() {
  const { token } = useContext(AuthContext);
  const [hospitals, setHospitals] = useState([]);
  const [search, setSearch] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [detailsModal, setDetailsModal] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadHospitals = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminHospitals(
        { search, availability: availabilityFilter === 'All' ? '' : availabilityFilter },
        token
      );
      setHospitals(Array.isArray(data) ? data : []);
    } catch {
      setError('Unable to load hospitals.');
    } finally {
      setLoading(false);
    }
  }, [token, search, availabilityFilter]);

  useEffect(() => {
    loadHospitals();
  }, [loadHospitals]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setError('');
    setModalOpen(true);
  };

  const openEditModal = (h) => {
    setEditingId(h._id);
    setForm({
      name: h.name || '',
      address: h.address || '',
      contactNumber: h.contactNumber || '',
      emergencyContact: h.emergencyContact || '',
      coordinatorName: h.coordinatorName || '',
      totalBeds: h.capacity?.totalBeds ?? 0,
      availableBeds: h.capacity?.availableBeds ?? 0,
      icuBeds: h.capacity?.icuBeds ?? 0,
      availableIcuBeds: h.capacity?.availableIcuBeds ?? 0,
      edCapacity: h.capacity?.edCapacity ?? 0,
    });
    setError('');
    setModalOpen(true);
  };

  const openDetails = async (id) => {
    setError('');
    try {
      const data = await getAdminHospitalById(id, token);
      setDetailsModal(data);
    } catch {
      setError('Unable to load hospital details.');
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    const payload = {
      name: form.name,
      address: form.address,
      contactNumber: form.contactNumber,
      emergencyContact: form.emergencyContact,
      coordinatorName: form.coordinatorName,
      capacity: {
        totalBeds: Number(form.totalBeds),
        availableBeds: Number(form.availableBeds),
        icuBeds: Number(form.icuBeds),
        availableIcuBeds: Number(form.availableIcuBeds),
        edCapacity: Number(form.edCapacity),
      },
    };
    if (payload.capacity.availableBeds > payload.capacity.totalBeds) {
      return setError('Available beds cannot exceed total beds.');
    }
    if (payload.capacity.availableIcuBeds > payload.capacity.icuBeds) {
      return setError('Available ICU beds cannot exceed total ICU beds.');
    }

    setSaving(true);
    try {
      if (editingId) {
        await updateAdminHospital(editingId, payload, token);
        setMessage('Hospital profile & capacity updated.');
      } else {
        await createAdminHospital(payload, token);
        setMessage('Hospital registered.');
      }
      setModalOpen(false);
      await loadHospitals();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save hospital.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setError('');
    setMessage('');
    try {
      await deleteAdminHospital(deleteTarget._id, token);
      setDeleteTarget(null);
      setMessage('Hospital removed.');
      await loadHospitals();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete hospital.');
    }
  };

  return (
    <AdminLayout title="Hospitals">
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
                placeholder="Search hospitals by name, address, or coordinator..."
                className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <select
              value={availabilityFilter}
              onChange={(e) => setAvailabilityFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="All">Capacity: All</option>
              <option value="available">Has Available Beds</option>
              <option value="icu">Has Available ICU Beds</option>
              <option value="full">Full (0 Beds)</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadHospitals}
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
              Register Hospital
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
            <div className="p-8 text-center text-sm text-slate-500">Loading hospitals...</div>
          ) : hospitals.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">No hospital data available.</p>
              <p className="text-xs text-slate-500">Register a hospital or connect via the Hospital Portal.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-6 py-3">Hospital</th>
                    <th className="px-6 py-3">Coordinator & Contact</th>
                    <th className="px-6 py-3">General Beds</th>
                    <th className="px-6 py-3">ICU Beds</th>
                    <th className="px-6 py-3">Incoming Transfers</th>
                    <th className="px-6 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {hospitals.map((h) => (
                    <tr key={h._id} className="hover:bg-slate-50">
                      <td className="px-6 py-3.5 font-medium text-slate-900">
                        <div>{h.name || 'Unnamed Hospital'}</div>
                        <p className="text-xs text-slate-500 font-normal">{h.address || '—'}</p>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">
                        <div className="font-medium text-slate-800">{h.coordinatorName || '—'}</div>
                        <div>{h.emergencyContact || h.contactNumber || '—'}</div>
                      </td>
                      <td className="px-6 py-3.5 text-xs">
                        <span className="font-semibold text-emerald-700">
                          {h.capacity?.availableBeds ?? 0}
                        </span>{' '}
                        / {h.capacity?.totalBeds ?? 0} avail
                      </td>
                      <td className="px-6 py-3.5 text-xs">
                        <span className="font-semibold text-blue-700">
                          {h.capacity?.availableIcuBeds ?? 0}
                        </span>{' '}
                        / {h.capacity?.icuBeds ?? 0} avail
                      </td>
                      <td className="px-6 py-3.5 text-xs text-slate-600">
                        {h.transferStats?.active ?? 0} active ({h.transferStats?.total ?? 0} total)
                      </td>
                      <td className="px-6 py-3.5 text-right space-x-2">
                        <button
                          type="button"
                          onClick={() => openDetails(h._id)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:text-blue-700"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditModal(h)}
                          className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(h)}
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
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {editingId ? 'Edit Hospital' : 'Register Hospital'}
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
                <label className="block text-xs font-medium text-slate-700 mb-1">Hospital Name *</label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
                <input
                  type="text"
                  value={form.address}
                  onChange={(e) => setForm({ ...form, address: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Coordinator</label>
                  <input
                    type="text"
                    value={form.coordinatorName}
                    onChange={(e) => setForm({ ...form, coordinatorName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Emergency Contact</label>
                  <input
                    type="text"
                    value={form.emergencyContact}
                    onChange={(e) => setForm({ ...form, emergencyContact: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Total Beds</label>
                  <input
                    type="number"
                    min="0"
                    value={form.totalBeds}
                    onChange={(e) => setForm({ ...form, totalBeds: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Available Beds</label>
                  <input
                    type="number"
                    min="0"
                    value={form.availableBeds}
                    onChange={(e) => setForm({ ...form, availableBeds: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ICU Beds</label>
                  <input
                    type="number"
                    min="0"
                    value={form.icuBeds}
                    onChange={(e) => setForm({ ...form, icuBeds: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Avail ICU</label>
                  <input
                    type="number"
                    min="0"
                    value={form.availableIcuBeds}
                    onChange={(e) => setForm({ ...form, availableIcuBeds: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">ED Capacity</label>
                  <input
                    type="number"
                    min="0"
                    value={form.edCapacity}
                    onChange={(e) => setForm({ ...form, edCapacity: e.target.value })}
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
                  {saving ? 'Saving...' : 'Save Hospital'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Details + Incoming Transfers Modal */}
      {detailsModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">{detailsModal.hospital?.name}</h3>
                <p className="text-xs text-slate-500">{detailsModal.hospital?.address || 'No address'}</p>
              </div>
              <button type="button" onClick={() => setDetailsModal(null)} className="text-slate-400 hover:text-slate-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-slate-500">General Beds</p>
                <p className="font-bold text-slate-900 text-sm mt-1">
                  {detailsModal.hospital?.capacity?.availableBeds ?? 0} / {detailsModal.hospital?.capacity?.totalBeds ?? 0}
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-slate-500">ICU Beds</p>
                <p className="font-bold text-slate-900 text-sm mt-1">
                  {detailsModal.hospital?.capacity?.availableIcuBeds ?? 0} / {detailsModal.hospital?.capacity?.icuBeds ?? 0}
                </p>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg">
                <p className="text-slate-500">ED Capacity</p>
                <p className="font-bold text-slate-900 text-sm mt-1">
                  {detailsModal.hospital?.capacity?.edCapacity ?? 0}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Incoming Patient Transfers ({detailsModal.transfers?.length || 0})
              </h4>
              {(!detailsModal.transfers || detailsModal.transfers.length === 0) ? (
                <p className="text-xs text-slate-500">No transfer requests recorded for this hospital.</p>
              ) : (
                <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg">
                  {detailsModal.transfers.map((t) => (
                    <div key={t._id} className="p-3 flex items-center justify-between text-xs">
                      <div>
                        <p className="font-semibold text-slate-900">
                          {t.patientName || 'Patient'} · {t.condition || t.severity || 'Transfer'}
                        </p>
                        <p className="text-slate-500">
                          {t.incidentId?.type ? `Incident: ${t.incidentId.type}` : ''} {t.eta ? `· ETA: ${t.eta}` : ''}
                        </p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 font-medium">
                        {t.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-lg w-full max-w-sm p-6 space-y-4">
            <h3 className="text-base font-bold text-slate-900">Delete Hospital</h3>
            <p className="text-sm text-slate-600">
              Remove <span className="font-semibold">{deleteTarget.name}</span> from the platform?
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
