import React, { useContext, useEffect, useState } from 'react';
import { Building2, CheckCircle2, Save } from 'lucide-react';
import HospitalLayout from '../layouts/HospitalLayout';
import { AuthContext } from '../context/AuthContext';
import {
  getHospitalProfile,
  updateHospitalProfile,
} from '../services/hospitalService';

export default function HospitalProfile() {
  const { token } = useContext(AuthContext);
  const [profile, setProfile] = useState({
    name: '',
    address: '',
    contactNumber: '',
    emergencyContact: '',
    coordinatorName: '',
    specialtiesText: '',
    facilitiesText: '',
    capacity: null,
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    setLoading(true);
    getHospitalProfile(token)
      .then((res) => {
        setProfile({
          name: res.name || '',
          address: res.address || '',
          contactNumber: res.contactNumber || '',
          emergencyContact: res.emergencyContact || '',
          coordinatorName: res.coordinatorName || '',
          specialtiesText: Array.isArray(res.specialties) ? res.specialties.join(', ') : '',
          facilitiesText: Array.isArray(res.facilities) ? res.facilities.join(', ') : '',
          capacity: res.capacity || null,
        });
      })
      .catch((err) => setError(err.response?.data?.message || 'Unable to load hospital profile.'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const payload = {
        name: profile.name.trim(),
        address: profile.address.trim(),
        contactNumber: profile.contactNumber.trim(),
        emergencyContact: profile.emergencyContact.trim(),
        coordinatorName: profile.coordinatorName.trim(),
        specialties: profile.specialtiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
        facilities: profile.facilitiesText
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const updated = await updateHospitalProfile(payload, token);
      setProfile((prev) => ({ ...prev, capacity: updated.capacity }));
      setSuccess('Hospital profile saved.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <HospitalLayout
      title="Hospital Profile"
      subtitle="Manage facility identity, contacts, specialties, and medical equipment"
      hospitalName={profile.name}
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
            <Building2 className="w-5 h-5 text-slate-700" />
            <h2 className="text-base font-bold">Facility Information</h2>
          </div>

          {loading ? (
            <p className="text-sm text-slate-500">Loading profile...</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hospital Name
                  </label>
                  <input
                    type="text"
                    required
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Hospital Coordinator
                  </label>
                  <input
                    type="text"
                    value={profile.coordinatorName}
                    onChange={(e) => setProfile({ ...profile, coordinatorName: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Contact Number
                  </label>
                  <input
                    type="text"
                    value={profile.contactNumber}
                    onChange={(e) => setProfile({ ...profile, contactNumber: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Emergency Contact
                  </label>
                  <input
                    type="text"
                    value={profile.emergencyContact}
                    onChange={(e) => setProfile({ ...profile, emergencyContact: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hospital Address
                </label>
                <input
                  type="text"
                  value={profile.address}
                  onChange={(e) => setProfile({ ...profile, address: e.target.value })}
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Medical Specialties (comma-separated)
                </label>
                <input
                  type="text"
                  value={profile.specialtiesText}
                  onChange={(e) => setProfile({ ...profile, specialtiesText: e.target.value })}
                  placeholder="e.g. Trauma, Cardiology, Burn Unit"
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Available Facilities (comma-separated)
                </label>
                <input
                  type="text"
                  value={profile.facilitiesText}
                  onChange={(e) => setProfile({ ...profile, facilitiesText: e.target.value })}
                  placeholder="e.g. ICU, CT Scanner, Blood Bank"
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm"
                />
              </div>

              {profile.capacity && (
                <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 grid grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-slate-500 block">Total Beds</span>
                    <span className="font-bold text-slate-900 text-sm">{profile.capacity.totalBeds}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Available Beds</span>
                    <span className="font-bold text-emerald-600 text-sm">{profile.capacity.availableBeds}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Available ICU</span>
                    <span className="font-bold text-blue-600 text-sm">{profile.capacity.availableIcuBeds}</span>
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-5 py-2.5 rounded-lg transition-colors disabled:opacity-60"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </form>
          )}
        </div>
      </div>
    </HospitalLayout>
  );
}
