import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Save, User } from 'lucide-react';
import ResponderLayout from '../layouts/ResponderLayout';
import { AuthContext } from '../context/AuthContext';
import {
  getResponderMe,
  updateResponderAvailability,
  updateResponderProfile,
} from '../services/responderService';

export default function ResponderProfile() {
  const { token } = useContext(AuthContext);
  const [responder, setResponder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [availability, setAvailability] = useState('Available');
  const [form, setForm] = useState({
    phone: '',
    unit: '',
    assignedArea: '',
    location: '',
    skillsText: '',
    certificationsText: '',
    equipmentText: '',
  });

  const loadProfile = useCallback(async () => {
    setLoading(true);
    try {
      const data = await getResponderMe(token);
      const r = data?.responder;
      if (r) {
        setResponder(r);
        setAvailability(r.availability || 'Available');
        setForm({
          phone: r.phone || '',
          unit: r.unit || '',
          assignedArea: r.assignedArea || '',
          location: r.location || '',
          skillsText: (r.skills || []).join(', '),
          certificationsText: (r.certifications || []).join(', '),
          equipmentText: (r.equipmentAssigned || []).join(', '),
        });
      }
    } catch {
      setError('Unable to load responder profile.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleAvailabilitySubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    setMessage('');
    setSaving(true);
    try {
      const updated = await updateResponderAvailability(availability, token);
      setResponder(updated);
      setMessage(`Availability updated to ${updated.availability}.`);
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to update availability.');
    } finally {
      setSaving(false);
    }
  };

  const handleProfileSubmit = async (e) => {
    e.preventDefault();
    if (saving) return;
    setError('');
    setMessage('');
    setSaving(true);
    const splitCsv = (str) =>
      str
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    try {
      const updated = await updateResponderProfile(
        {
          phone: form.phone,
          unit: form.unit,
          assignedArea: form.assignedArea,
          location: form.location,
          skills: splitCsv(form.skillsText),
          certifications: splitCsv(form.certificationsText),
          equipmentAssigned: splitCsv(form.equipmentText),
        },
        token
      );
      setResponder(updated);
      setMessage('Responder profile saved.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <ResponderLayout title="Profile & Availability" responderInfo={responder}>
      <div className="max-w-3xl space-y-6">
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
            Loading profile...
          </div>
        ) : (
          <>
            {/* Identity & Availability */}
            <form
              onSubmit={handleAvailabilitySubmit}
              className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-slate-500" />
                  <h2 className="text-sm font-semibold text-slate-900">Responder Identity &amp; Status</h2>
                </div>
                <span className="text-xs font-mono text-slate-400">ID: {responder?._id}</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-xs text-slate-500 uppercase">Name</p>
                  <p className="font-semibold text-slate-900 mt-1">{responder?.name}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">Role Type</p>
                  <p className="text-slate-900 mt-1">{responder?.roleType}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 uppercase">Email</p>
                  <p className="text-slate-900 mt-1">{responder?.email || '—'}</p>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-end gap-3 pt-2 border-t border-slate-100">
                <div className="flex-1">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Operational Availability
                  </label>
                  <select
                    value={availability}
                    onChange={(e) => setAvailability(e.target.value)}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm bg-white"
                  >
                    <option value="Available">Available</option>
                    <option value="Assigned">Assigned</option>
                    <option value="On Mission">On Mission</option>
                    <option value="Unavailable">Unavailable</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg"
                >
                  Update Availability
                </button>
              </div>
            </form>

            {/* Operational Profile Details */}
            <form
              onSubmit={handleProfileSubmit}
              className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4"
            >
              <h2 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3">
                Unit, Skills &amp; Equipment
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Contact Phone</label>
                  <input
                    type="text"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Team / Unit</label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Assigned Area</label>
                  <input
                    type="text"
                    value={form.assignedArea}
                    onChange={(e) => setForm({ ...form, assignedArea: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Base Station / Location</label>
                  <input
                    type="text"
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Skills (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.skillsText}
                    onChange={(e) => setForm({ ...form, skillsText: e.target.value })}
                    placeholder="Trauma Care, Swift Water Rescue, Rope Access"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Certifications (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.certificationsText}
                    onChange={(e) => setForm({ ...form, certificationsText: e.target.value })}
                    placeholder="EMT-B, HAZMAT Level 1"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Equipment Assigned (comma-separated)
                  </label>
                  <input
                    type="text"
                    value={form.equipmentText}
                    onChange={(e) => setForm({ ...form, equipmentText: e.target.value })}
                    placeholder="Trauma Kit, Portable Radio, Thermal Camera"
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg"
                >
                  <Save className="w-3.5 h-3.5" />
                  {saving ? 'Saving...' : 'Save Profile'}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </ResponderLayout>
  );
}
