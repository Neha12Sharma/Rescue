import React, { useCallback, useContext, useEffect, useState } from 'react';
import { BedDouble, CheckCircle2, Save } from 'lucide-react';
import HospitalLayout from '../layouts/HospitalLayout';
import { AuthContext } from '../context/AuthContext';
import {
  getHospitalCapacity,
  updateHospitalCapacity,
} from '../services/hospitalService';

export default function HospitalCapacity() {
  const { token } = useContext(AuthContext);
  const [form, setForm] = useState({
    totalBeds: 0,
    availableBeds: 0,
    occupiedBeds: 0,
    icuBeds: 0,
    availableIcuBeds: 0,
    edCapacity: 0,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadCapacity = useCallback(() => {
    setLoading(true);
    getHospitalCapacity(token)
      .then((res) => {
        if (res) {
          setForm({
            totalBeds: res.totalBeds ?? 0,
            availableBeds: res.availableBeds ?? 0,
            occupiedBeds: res.occupiedBeds ?? 0,
            icuBeds: res.icuBeds ?? 0,
            availableIcuBeds: res.availableIcuBeds ?? 0,
            edCapacity: res.edCapacity ?? 0,
          });
        }
      })
      .catch((err) => setError(err.response?.data?.message || 'Unable to load capacity.'))
      .finally(() => setLoading(false));
  }, [token]);

  useEffect(() => {
    loadCapacity();
  }, [loadCapacity]);

  const handleChange = (field, val) => {
    setForm((prev) => ({ ...prev, [field]: val === '' ? '' : Number(val) }));
    setError('');
    setSuccess('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    const nums = Object.fromEntries(
      Object.entries(form).map(([k, v]) => [k, Number(v)])
    );

    for (const [k, v] of Object.entries(nums)) {
      if (!Number.isFinite(v) || v < 0) {
        setError(`${k} cannot be negative.`);
        return;
      }
    }
    if (nums.availableBeds > nums.totalBeds) {
      setError('Available beds cannot exceed total beds.');
      return;
    }
    if (nums.occupiedBeds > nums.totalBeds) {
      setError('Occupied beds cannot exceed total beds.');
      return;
    }
    if (nums.availableIcuBeds > nums.icuBeds) {
      setError('Available ICU beds cannot exceed total ICU beds.');
      return;
    }

    setSaving(true);
    try {
      const updated = await updateHospitalCapacity(nums, token);
      setForm(updated);
      setSuccess('Hospital bed capacity updated in database.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update capacity.');
    } finally {
      setSaving(false);
    }
  };

  const fields = [
    { key: 'totalBeds', label: 'Total Beds' },
    { key: 'availableBeds', label: 'Available Beds' },
    { key: 'occupiedBeds', label: 'Occupied Beds' },
    { key: 'icuBeds', label: 'Total ICU Beds' },
    { key: 'availableIcuBeds', label: 'Available ICU Beds' },
    { key: 'edCapacity', label: 'Emergency Department Capacity' },
  ];

  return (
    <HospitalLayout
      title="Bed & Capacity Management"
      subtitle="Maintain accurate real-time bed and ICU availability"
    >
      <div className="max-w-3xl space-y-6">
        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 rounded-lg px-4 py-2.5 text-xs font-medium flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            {success}
          </div>
        )}
        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-2.5 text-xs font-medium">
            {error}
          </div>
        )}

        <div className="bg-white text-slate-900 rounded-xl border border-slate-200 shadow-sm p-6 sm:p-8">
          <div className="flex items-center gap-2.5 mb-6">
            <BedDouble className="w-5 h-5 text-slate-700" />
            <h2 className="text-base font-bold">Facility Capacity</h2>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Loading capacity...</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {fields.map((f) => (
                  <div key={f.key}>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {f.label}
                    </label>
                    <input
                      type="number"
                      min="0"
                      required
                      value={form[f.key]}
                      onChange={(e) => handleChange(f.key, e.target.value)}
                      className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-5 py-2.5 rounded-lg transition-colors disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Capacity'}
              </button>
            </form>
          )}
        </div>
      </div>
    </HospitalLayout>
  );
}
