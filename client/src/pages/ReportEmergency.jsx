import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import PublicLayout from '../layouts/PublicLayout';
import { createIncident } from '../services/incidentService';

const disasterFields = {
  Fire: [
    { name: 'fireSize', label: 'Fire size', type: 'select', options: ['Small', 'Medium', 'Large'] },
    { name: 'anyTrapped', label: 'Anyone trapped?', type: 'select', options: ['Yes', 'No', 'Unknown'] },
    { name: 'peopleAffected', label: 'Approx. people affected', type: 'number' },
    { name: 'heavySmoke', label: 'Heavy smoke?', type: 'select', options: ['Yes', 'No'] },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'media', label: 'Photo/Video URL', type: 'text' },
  ],
  Flood: [
    { name: 'waterLevel', label: 'Water level', type: 'select', options: ['Ankle', 'Knee', 'Waist', 'Above waist'] },
    { name: 'peopleTrapped', label: 'People trapped?', type: 'select', options: ['Yes', 'No'] },
    { name: 'roadBlocked', label: 'Road blocked?', type: 'select', options: ['Yes', 'No'] },
    { name: 'buildingsAffected', label: 'Buildings affected?', type: 'select', options: ['Yes', 'No'] },
    { name: 'evacuationNeeded', label: 'People needing evacuation', type: 'number' },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'media', label: 'Photo/Video URL', type: 'text' },
  ],
  Earthquake: [
    { name: 'buildingDamage', label: 'Building damage', type: 'select', options: ['None', 'Minor', 'Major', 'Collapsed'] },
    { name: 'peopleTrapped', label: 'People trapped?', type: 'select', options: ['Yes', 'No'] },
    { name: 'injuredPeople', label: 'Approx. injured people', type: 'number' },
    { name: 'roadBlocked', label: 'Road blocked?', type: 'select', options: ['Yes', 'No'] },
    { name: 'hazard', label: 'Gas/electric hazard?', type: 'select', options: ['Yes', 'No'] },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'media', label: 'Photo/Video URL', type: 'text' },
  ],
  'Road Accident': [
    { name: 'vehicles', label: 'Number of vehicles', type: 'number' },
    { name: 'injuredPeople', label: 'Approx. injured people', type: 'number' },
    { name: 'anyTrapped', label: 'Anyone trapped?', type: 'select', options: ['Yes', 'No'] },
    { name: 'fireSmoke', label: 'Fire/smoke?', type: 'select', options: ['Yes', 'No'] },
    { name: 'roadBlocked', label: 'Road blocked?', type: 'select', options: ['Yes', 'No'] },
    { name: 'description', label: 'Description', type: 'textarea' },
    { name: 'media', label: 'Photo/Video URL', type: 'text' },
  ],
};

const inputClass =
  'w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900';

export default function ReportEmergency() {
  const [type, setType] = useState('');
  const [formData, setFormData] = useState({});
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!type) return setError('Select a disaster type');
    const { media, ...rest } = formData;
    const payload = {
      location: { type: 'Point', coordinates: [0, 0] },
      ...rest,
      type,
      ...(media ? { media: [{ url: media, type: 'link' }] } : {}),
    };
    try {
      await createIncident(payload);
      navigate('/citizen/reports');
    } catch (err) {
      console.error(err);
      setError('Submission failed');
    }
  };

  const fields = type ? disasterFields[type] : [];

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10">
        <div className="mb-6">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Report Emergency</h1>
          <p className="text-sm text-slate-600 mt-1">
            Provide incident details and coordinates to notify dispatchers.
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 shadow-sm">
          {error && (
            <div className="mb-5 px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1.5">
                Disaster Type
              </label>
              <select
                value={type}
                onChange={(e) => { setType(e.target.value); setFormData({}); }}
                className={inputClass}
                required
              >
                <option value="">Select…</option>
                {Object.keys(disasterFields).map((d) => (
                  <option key={d} value={d}>{d}</option>
                ))}
              </select>
            </div>

            {fields.map((f) => (
              <div key={f.name}>
                <label className="block text-sm font-medium text-slate-700 mb-1.5" htmlFor={f.name}>
                  {f.label}
                </label>
                {f.type === 'select' && (
                  <select
                    id={f.name}
                    name={f.name}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  >
                    <option value="">Select…</option>
                    {f.options.map((opt) => (
                      <option key={opt} value={opt}>{opt}</option>
                    ))}
                  </select>
                )}
                {f.type === 'textarea' && (
                  <textarea
                    id={f.name}
                    name={f.name}
                    onChange={handleChange}
                    className={inputClass}
                    rows={3}
                    required
                  />
                )}
                {(f.type === 'text' || f.type === 'number') && (
                  <input
                    id={f.name}
                    name={f.name}
                    type={f.type}
                    onChange={handleChange}
                    className={inputClass}
                    required
                  />
                )}
              </div>
            ))}

            {/* Simple location inputs (lat/lng) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Latitude</label>
                <input
                  type="number"
                  step="any"
                  name="lat"
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      location: {
                        type: 'Point',
                        coordinates: [p.location?.coordinates?.[0] ?? 0, parseFloat(e.target.value)],
                      },
                    }))
                  }
                  className={inputClass}
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1.5">Longitude</label>
                <input
                  type="number"
                  step="any"
                  name="lng"
                  onChange={(e) =>
                    setFormData((p) => ({
                      ...p,
                      location: {
                        type: 'Point',
                        coordinates: [parseFloat(e.target.value), p.location?.coordinates?.[1] ?? 0],
                      },
                    }))
                  }
                  className={inputClass}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-red-600 hover:bg-red-700 text-white font-semibold py-2.5 px-4 rounded-lg shadow-sm transition-colors"
            >
              Submit Report
            </button>
          </form>
        </div>
      </div>
    </PublicLayout>
  );
}
