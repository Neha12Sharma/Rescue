import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  FileText,
  ImagePlus,
  Loader2,
  MapPin,
  Phone,
  Send,
  ShieldAlert,
  Siren,
} from 'lucide-react';
import PublicLayout from '../layouts/PublicLayout';
import { createIncident } from '../services/incidentService';

const DISASTER_TYPES = [
  'Fire',
  'Flood',
  'Earthquake',
  'Road Accident',
  'Medical Emergency',
  'Building Collapse',
  'Other',
];

const disasterFields = {
  Fire: [
    { name: 'fireSize', label: 'Fire size', type: 'select', options: ['Small', 'Medium', 'Large'] },
    { name: 'anyTrapped', label: 'Anyone trapped?', type: 'select', options: ['Yes', 'No', 'Unknown'] },
    { name: 'peopleAffected', label: 'Approx. people affected', type: 'number', placeholder: 'e.g. 5' },
    { name: 'heavySmoke', label: 'Heavy smoke?', type: 'select', options: ['Yes', 'No'] },
  ],
  Flood: [
    { name: 'waterLevel', label: 'Water level', type: 'select', options: ['Ankle', 'Knee', 'Waist', 'Above waist'] },
    { name: 'peopleTrapped', label: 'People trapped?', type: 'select', options: ['Yes', 'No'] },
    { name: 'roadBlocked', label: 'Road blocked?', type: 'select', options: ['Yes', 'No'] },
    { name: 'evacuationNeeded', label: 'People needing evacuation', type: 'number', placeholder: 'e.g. 10' },
  ],
  Earthquake: [
    { name: 'buildingDamage', label: 'Building damage', type: 'select', options: ['None', 'Minor', 'Major', 'Collapsed'] },
    { name: 'peopleTrapped', label: 'People trapped?', type: 'select', options: ['Yes', 'No'] },
    { name: 'injuredPeople', label: 'Approx. injured people', type: 'number', placeholder: 'e.g. 3' },
    { name: 'hazard', label: 'Gas/electric hazard?', type: 'select', options: ['Yes', 'No'] },
  ],
  'Road Accident': [
    { name: 'vehicles', label: 'Number of vehicles', type: 'number', placeholder: 'e.g. 2' },
    { name: 'injuredPeople', label: 'Approx. injured people', type: 'number', placeholder: 'e.g. 2' },
    { name: 'anyTrapped', label: 'Anyone trapped?', type: 'select', options: ['Yes', 'No'] },
    { name: 'roadBlocked', label: 'Road blocked?', type: 'select', options: ['Yes', 'No'] },
  ],
};

function projectPreview(lng, lat) {
  const clampedLng = Math.max(-180, Math.min(180, Number(lng) || 0));
  const clampedLat = Math.max(-90, Math.min(90, Number(lat) || 0));
  const x = ((clampedLng + 180) / 360) * 320 + 20;
  const y = ((90 - clampedLat) / 180) * 100 + 20;
  return { x, y };
}

const inputClass =
  'w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm text-[#111827] placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-[#DC2626] focus:border-[#DC2626] transition-colors';

export default function ReportEmergency() {
  const [type, setType] = useState('');
  const [formData, setFormData] = useState({});
  const [lat, setLat] = useState('');
  const [lng, setLng] = useState('');
  const [description, setDescription] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [mediaUrl, setMediaUrl] = useState('');

  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoMessage, setGeoMessage] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submittedIncident, setSubmittedIncident] = useState(null);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleUseCurrentLocation = () => {
    setGeoMessage('');
    if (!navigator.geolocation) {
      setGeoMessage('Geolocation is not supported by your browser.');
      return;
    }
    setGeoLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setLat(pos.coords.latitude.toFixed(6));
        setLng(pos.coords.longitude.toFixed(6));
        setFieldErrors((prev) => ({ ...prev, lat: '', lng: '' }));
        setGeoLoading(false);
      },
      () => {
        setGeoMessage('Unable to retrieve location. Please enter coordinates manually.');
        setGeoLoading(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handleImageFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setMediaUrl(file.name);
  };

  const validate = () => {
    const errs = {};
    if (!type) errs.type = 'Please select a disaster type.';
    const parsedLat = parseFloat(lat);
    const parsedLng = parseFloat(lng);
    if (lat === '' || Number.isNaN(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      errs.lat = 'Enter a valid latitude (-90 to 90).';
    }
    if (lng === '' || Number.isNaN(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      errs.lng = 'Enter a valid longitude (-180 to 180).';
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handlePreSubmit = (e) => {
    e.preventDefault();
    setSubmitError('');
    if (validate()) {
      setConfirmOpen(true);
    }
  };

  const handleConfirmSubmit = async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError('');
    const payload = {
      type,
      ...formData,
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(contactNumber.trim() ? { contactNumber: contactNumber.trim() } : {}),
      ...(mediaUrl.trim() ? { media: [mediaUrl.trim()] } : {}),
      location: {
        type: 'Point',
        coordinates: [parseFloat(lng), parseFloat(lat)],
      },
    };
    try {
      const created = await createIncident(payload);
      setConfirmOpen(false);
      setSubmittedIncident(created);
    } catch (err) {
      console.error(err);
      setConfirmOpen(false);
      setSubmitError(
        err.response?.data?.message || 'Submission failed. Please check your connection and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = () => {
    setType('');
    setFormData({});
    setLat('');
    setLng('');
    setDescription('');
    setContactNumber('');
    setMediaUrl('');
    setFieldErrors({});
    setSubmitError('');
    setSubmittedIncident(null);
  };

  const fields = type && disasterFields[type] ? disasterFields[type] : [];
  const hasValidCoords =
    lat !== '' &&
    lng !== '' &&
    !Number.isNaN(parseFloat(lat)) &&
    !Number.isNaN(parseFloat(lng));
  const previewPos = hasValidCoords ? projectPreview(lng, lat) : null;

  if (submittedIncident) {
    return (
      <PublicLayout>
        <div className="max-w-xl mx-auto px-4 sm:px-6 py-14">
          <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm text-center space-y-5">
            <div className="w-14 h-14 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-7 h-7 text-emerald-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-[#111827]">Emergency Report Submitted</h1>
              <p className="text-sm text-slate-600 mt-1.5">
                Your incident has been logged and is now visible to dispatchers.
              </p>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left text-sm space-y-2">
              <div className="flex justify-between">
                <span className="text-slate-500">Type</span>
                <span className="font-semibold text-[#111827]">{submittedIncident.type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Status</span>
                <span className="font-semibold text-emerald-700">{submittedIncident.status}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Coordinates</span>
                <span className="font-medium text-slate-800">
                  {lat}, {lng}
                </span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Link
                to="/citizen/reports"
                className="flex-1 bg-[#111827] hover:bg-slate-800 text-white text-sm font-semibold py-2.5 px-4 rounded-lg transition-colors"
              >
                View My Reports
              </Link>
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 text-sm font-semibold py-2.5 px-4 rounded-lg transition-colors"
              >
                Submit Another Report
              </button>
            </div>
          </div>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        {/* Heading */}
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-red-50 border border-red-100 mb-1">
            <Siren className="w-6 h-6 text-[#DC2626]" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#111827]">
            Report an <span className="text-[#DC2626]">Emergency</span>
          </h1>
          <p className="text-sm sm:text-base text-slate-600">
            Provide accurate incident details and location coordinates so responders can be dispatched quickly.
          </p>
        </div>

        {/* Emergency Warning Banner */}
        <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3.5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
          <p className="text-sm text-red-900">
            <span className="font-semibold">Immediate Danger:</span> If someone is in immediate life-threatening danger, call your local emergency number (e.g. 911 / 112) right away in addition to submitting this report.
          </p>
        </div>

        {/* Main Card */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left Info Panel */}
            <div className="lg:col-span-4 bg-red-50/70 border-b lg:border-b-0 lg:border-r border-slate-200 p-6 sm:p-8 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <h2 className="text-lg font-bold text-[#111827]">In Need of Help?</h2>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Complete the essential fields on the right to alert emergency coordinators immediately.
                </p>
                <ul className="space-y-3 text-sm text-slate-700 pt-2">
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#DC2626] shrink-0" />
                    Select the emergency category
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#DC2626] shrink-0" />
                    Share or auto-detect your location
                  </li>
                  <li className="flex items-center gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-[#DC2626] shrink-0" />
                    Add optional context or contact info
                  </li>
                </ul>
              </div>

              <div className="rounded-xl bg-white border border-red-100 p-4 text-xs text-slate-600 space-y-1">
                <p className="font-semibold text-[#111827] flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-[#DC2626]" />
                  Direct Dispatch Feed
                </p>
                <p>Reports are stored immediately and routed to active responders.</p>
              </div>
            </div>

            {/* Right Form */}
            <form onSubmit={handlePreSubmit} noValidate className="lg:col-span-8 p-6 sm:p-8 space-y-6">
              {submitError && (
                <div className="px-4 py-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                  {submitError}
                </div>
              )}

              {/* 1. Disaster Type */}
              <div>
                <label htmlFor="disaster-type" className="flex items-center gap-2 text-sm font-semibold text-[#111827] mb-1.5">
                  <Siren className="w-4 h-4 text-[#DC2626]" />
                  Disaster Type <span className="text-[#DC2626]">*</span>
                </label>
                <select
                  id="disaster-type"
                  value={type}
                  onChange={(e) => {
                    setType(e.target.value);
                    setFormData({});
                    setFieldErrors((prev) => ({ ...prev, type: '' }));
                  }}
                  className={inputClass}
                >
                  <option value="">Select Disaster Type…</option>
                  {DISASTER_TYPES.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                {fieldErrors.type && (
                  <p className="text-xs text-[#DC2626] mt-1">{fieldErrors.type}</p>
                )}
              </div>

              {/* Dynamic Disaster-Specific Fields */}
              {fields.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                  {fields.map((f) => (
                    <div key={f.name}>
                      <label htmlFor={f.name} className="block text-sm font-medium text-slate-700 mb-1.5">
                        {f.label}
                      </label>
                      {f.type === 'select' ? (
                        <select
                          id={f.name}
                          name={f.name}
                          onChange={handleFieldChange}
                          className={inputClass}
                        >
                          <option value="">Select…</option>
                          {f.options.map((opt) => (
                            <option key={opt} value={opt}>
                              {opt}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          id={f.name}
                          name={f.name}
                          type={f.type}
                          placeholder={f.placeholder || ''}
                          onChange={handleFieldChange}
                          className={inputClass}
                        />
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* 2. Location */}
              <div className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm font-semibold text-[#111827]">
                    <MapPin className="w-4 h-4 text-[#DC2626]" />
                    Location Coordinates <span className="text-[#DC2626]">*</span>
                  </span>
                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    disabled={geoLoading}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#111827] bg-slate-100 hover:bg-slate-200 border border-slate-300 px-3 py-1.5 rounded-lg transition-colors disabled:opacity-60"
                  >
                    {geoLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Crosshair className="w-3.5 h-3.5 text-[#DC2626]" />
                    )}
                    {geoLoading ? 'Detecting…' : 'Use My Current Location'}
                  </button>
                </div>

                {geoMessage && <p className="text-xs text-amber-700">{geoMessage}</p>}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="lat" className="block text-xs font-medium text-slate-600 mb-1">
                      Latitude
                    </label>
                    <input
                      id="lat"
                      type="number"
                      step="any"
                      value={lat}
                      placeholder="e.g. 19.0760"
                      onChange={(e) => {
                        setLat(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, lat: '' }));
                      }}
                      className={inputClass}
                    />
                    {fieldErrors.lat && (
                      <p className="text-xs text-[#DC2626] mt-1">{fieldErrors.lat}</p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="lng" className="block text-xs font-medium text-slate-600 mb-1">
                      Longitude
                    </label>
                    <input
                      id="lng"
                      type="number"
                      step="any"
                      value={lng}
                      placeholder="e.g. 72.8777"
                      onChange={(e) => {
                        setLng(e.target.value);
                        setFieldErrors((prev) => ({ ...prev, lng: '' }));
                      }}
                      className={inputClass}
                    />
                    {fieldErrors.lng && (
                      <p className="text-xs text-[#DC2626] mt-1">{fieldErrors.lng}</p>
                    )}
                  </div>
                </div>

                {/* Map Preview */}
                {previewPos && (
                  <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                    <div className="flex items-center justify-between text-xs text-slate-500 mb-2">
                      <span className="font-medium text-slate-700">Selected Location Preview</span>
                      <span>
                        {parseFloat(lat).toFixed(4)}, {parseFloat(lng).toFixed(4)}
                      </span>
                    </div>
                    <svg viewBox="0 0 360 140" className="w-full h-28 bg-white rounded-lg border border-slate-200">
                      <defs>
                        <pattern id="previewGrid" width="24" height="24" patternUnits="userSpaceOnUse">
                          <path d="M 24 0 L 0 0 0 24" fill="none" stroke="#f1f5f9" strokeWidth="1" />
                        </pattern>
                      </defs>
                      <rect width="360" height="140" fill="url(#previewGrid)" />
                      <circle cx={previewPos.x} cy={previewPos.y} r="14" fill="#DC2626" opacity="0.18" />
                      <circle cx={previewPos.x} cy={previewPos.y} r="6" fill="#DC2626" stroke="#fff" strokeWidth="2" />
                    </svg>
                  </div>
                )}
              </div>

              {/* 3. Additional Details */}
              <div className="space-y-4">
                <div>
                  <label htmlFor="description" className="flex items-center gap-2 text-sm font-semibold text-[#111827] mb-1.5">
                    <FileText className="w-4 h-4 text-slate-500" />
                    Additional Details <span className="text-xs font-normal text-slate-400">(Optional)</span>
                  </label>
                  <textarea
                    id="description"
                    rows={3}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe the situation, visible hazards, or access landmarks..."
                    className={inputClass}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="media" className="flex items-center gap-2 text-sm font-semibold text-[#111827] mb-1.5">
                      <ImagePlus className="w-4 h-4 text-slate-500" />
                      Photo / Media <span className="text-xs font-normal text-slate-400">(Optional)</span>
                    </label>
                    <input
                      id="media"
                      type="text"
                      value={mediaUrl}
                      onChange={(e) => setMediaUrl(e.target.value)}
                      placeholder="Paste image URL or choose file below"
                      className={inputClass}
                    />
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageFile}
                      className="mt-2 block w-full text-xs text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border file:border-slate-300 file:text-xs file:font-medium file:bg-slate-50 file:text-slate-700 hover:file:bg-slate-100"
                    />
                  </div>

                  {/* 4. Contact Info */}
                  <div>
                    <label htmlFor="contact" className="flex items-center gap-2 text-sm font-semibold text-[#111827] mb-1.5">
                      <Phone className="w-4 h-4 text-slate-500" />
                      Contact Number <span className="text-xs font-normal text-slate-400">(Optional)</span>
                    </label>
                    <input
                      id="contact"
                      type="tel"
                      value={contactNumber}
                      onChange={(e) => setContactNumber(e.target.value)}
                      placeholder="e.g. +1 555-0199"
                      className={inputClass}
                    />
                    <p className="text-xs text-slate-400 mt-1">
                      For dispatcher follow-up if needed.
                    </p>
                  </div>
                </div>
              </div>

              {/* 5. Submit Button */}
              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 bg-[#DC2626] hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 text-white font-semibold py-3.5 px-6 rounded-xl shadow-sm transition-colors disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                Submit Emergency Report
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5 text-[#DC2626]" />
              </span>
              <div>
                <h3 className="text-base font-bold text-[#111827]">Confirm Emergency Report</h3>
                <p className="text-xs text-slate-500">Verify details before dispatching.</p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 text-sm space-y-1.5">
              <div className="flex justify-between">
                <span className="text-slate-500">Disaster Type</span>
                <span className="font-semibold text-[#111827]">{type}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Location</span>
                <span className="font-medium text-slate-800">
                  {lat}, {lng}
                </span>
              </div>
            </div>

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
                className="flex-1 bg-white hover:bg-slate-50 text-slate-700 border border-slate-300 text-sm font-semibold py-2.5 rounded-lg transition-colors"
              >
                Edit Details
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmSubmit}
                className="flex-1 inline-flex items-center justify-center gap-2 bg-[#DC2626] hover:bg-red-700 text-white text-sm font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-60"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitting ? 'Submitting...' : 'Confirm & Submit'}
              </button>
            </div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
}
