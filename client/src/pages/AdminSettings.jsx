import React, { useContext, useEffect, useState } from 'react';
import { Bell, Lock, Save, User } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import {
  changeAdminPassword,
  getAdminSettings,
  updateAdminPreferences,
  updateAdminProfile,
} from '../services/adminService';

export default function AdminSettings() {
  const { token, user: authUser } = useContext(AuthContext);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [profile, setProfile] = useState({
    name: authUser?.name || '',
    email: authUser?.email || '',
    phone: '',
    department: '',
  });

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });

  const [notifications, setNotifications] = useState({
    criticalAlerts: true,
    statusChanges: true,
    responderUpdates: true,
    hospitalTransfers: true,
  });

  const [systemConfig, setSystemConfig] = useState({
    organizationName: 'ResQ Emergency Command',
    emergencyHotline: '112',
    defaultMapZoom: 12,
    autoAssignSeverityAlert: true,
  });

  useEffect(() => {
    setLoading(true);
    getAdminSettings(token)
      .then((data) => {
        if (data.user) {
          setProfile({
            name: data.user.name || '',
            email: data.user.email || '',
            phone: data.user.phone || '',
            department: data.user.department || '',
          });
        }
        if (data.settings?.notifications) {
          setNotifications(data.settings.notifications);
        }
        if (data.settings?.systemConfig) {
          setSystemConfig(data.settings.systemConfig);
        }
      })
      .catch(() => setError('Unable to load settings.'))
      .finally(() => setLoading(false));
  }, [token]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await updateAdminProfile(
        { name: profile.name, phone: profile.phone, department: profile.department },
        token
      );
      setMessage('Profile settings saved.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update profile.');
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    if (passwords.newPassword !== passwords.confirmPassword) {
      return setError('New passwords do not match.');
    }
    try {
      await changeAdminPassword(
        {
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        },
        token
      );
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      setMessage('Password updated successfully.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to change password.');
    }
  };

  const handleSavePreferences = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await updateAdminPreferences(
        {
          notifications,
          systemConfig: {
            ...systemConfig,
            defaultMapZoom: Number(systemConfig.defaultMapZoom) || 12,
          },
        },
        token
      );
      setMessage('Notification and system preferences saved.');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save preferences.');
    }
  };

  return (
    <AdminLayout title="Settings">
      <div className="max-w-4xl space-y-6">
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
            Loading settings...
          </div>
        ) : (
          <>
            {/* Profile Settings */}
            <form
              onSubmit={handleSaveProfile}
              className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <User className="w-4 h-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-900">Administrator Profile</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    value={profile.name}
                    onChange={(e) => setProfile({ ...profile, name: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email (Read-only)</label>
                  <input
                    type="email"
                    disabled
                    value={profile.email}
                    className="w-full border border-slate-200 bg-slate-50 text-slate-500 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone</label>
                  <input
                    type="text"
                    value={profile.phone}
                    onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Department / Unit</label>
                  <input
                    type="text"
                    value={profile.department}
                    onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Profile
                </button>
              </div>
            </form>

            {/* Security / Password */}
            <form
              onSubmit={handleChangePassword}
              className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Lock className="w-4 h-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-900">Security & Password</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Current Password</label>
                  <input
                    type="password"
                    required
                    value={passwords.currentPassword}
                    onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwords.newPassword}
                    onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Confirm New Password</label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={passwords.confirmPassword}
                    onChange={(e) => setPasswords({ ...passwords, confirmPassword: e.target.value })}
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
                >
                  Update Password
                </button>
              </div>
            </form>

            {/* Notifications & System Configuration */}
            <form
              onSubmit={handleSavePreferences}
              className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-5"
            >
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Bell className="w-4 h-4 text-slate-500" />
                <h2 className="text-sm font-semibold text-slate-900">
                  Notifications & System Configuration
                </h2>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                {[
                  { key: 'criticalAlerts', label: 'Critical incident alerts' },
                  { key: 'statusChanges', label: 'Incident lifecycle status changes' },
                  { key: 'responderUpdates', label: 'Responder availability updates' },
                  { key: 'hospitalTransfers', label: 'Hospital transfer notifications' },
                ].map((item) => (
                  <label key={item.key} className="flex items-center gap-2.5 text-xs text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(notifications[item.key])}
                      onChange={(e) =>
                        setNotifications({ ...notifications, [item.key]: e.target.checked })
                      }
                      className="rounded border-slate-300"
                    />
                    {item.label}
                  </label>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-slate-100">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Organization Name</label>
                  <input
                    type="text"
                    value={systemConfig.organizationName}
                    onChange={(e) =>
                      setSystemConfig({ ...systemConfig, organizationName: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Emergency Hotline</label>
                  <input
                    type="text"
                    value={systemConfig.emergencyHotline}
                    onChange={(e) =>
                      setSystemConfig({ ...systemConfig, emergencyHotline: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Default Map Zoom</label>
                  <input
                    type="number"
                    min={3}
                    max={18}
                    value={systemConfig.defaultMapZoom}
                    onChange={(e) =>
                      setSystemConfig({ ...systemConfig, defaultMapZoom: e.target.value })
                    }
                    className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="flex justify-end">
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
                >
                  <Save className="w-3.5 h-3.5" />
                  Save Preferences
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </AdminLayout>
  );
}
