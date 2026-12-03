import React, { useCallback, useContext, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCheck, RefreshCw, Trash2 } from 'lucide-react';
import AdminLayout from '../layouts/AdminLayout';
import { AuthContext } from '../context/AuthContext';
import {
  deleteAdminNotification,
  getAdminNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from '../services/adminService';

export default function AdminNotifications() {
  const { token } = useContext(AuthContext);
  const [items, setItems] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [typeFilter, setTypeFilter] = useState('all');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getAdminNotifications(
        { type: typeFilter, unreadOnly: unreadOnly ? 'true' : '' },
        token
      );
      setItems(Array.isArray(data?.items) ? data.items : []);
      setUnreadCount(data?.unreadCount ?? 0);
    } catch {
      setError('Unable to load notifications.');
    } finally {
      setLoading(false);
    }
  }, [token, typeFilter, unreadOnly]);

  useEffect(() => {
    loadNotifications();
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    await markNotificationRead(id, token);
    await loadNotifications();
  };

  const handleMarkAllRead = async () => {
    await markAllNotificationsRead(token);
    await loadNotifications();
  };

  const handleDelete = async (id) => {
    await deleteAdminNotification(id, token);
    await loadNotifications();
  };

  return (
    <AdminLayout title="Notifications">
      <div className="space-y-5">
        <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium bg-white"
            >
              <option value="all">Type: All</option>
              <option value="incident">Incidents</option>
              <option value="dispatch">Dispatch</option>
              <option value="resource">Resources</option>
              <option value="hospital">Hospitals</option>
              <option value="system">System</option>
            </select>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={unreadOnly}
                onChange={(e) => setUnreadOnly(e.target.checked)}
                className="rounded border-slate-300"
              />
              Unread only ({unreadCount})
            </label>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={loadNotifications}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
            <button
              type="button"
              onClick={handleMarkAllRead}
              disabled={unreadCount === 0}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-40 text-white text-xs font-semibold rounded-lg"
            >
              <CheckCheck className="w-3.5 h-3.5" />
              Mark All Read
            </button>
          </div>
        </div>

        {error && (
          <div className="px-4 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading notifications...</div>
          ) : items.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <Bell className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">No operational notifications yet.</p>
              <p className="text-xs text-slate-500">Alerts will appear here when incidents, dispatches, or resource updates occur.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {items.map((n) => (
                <div
                  key={n._id}
                  className={`px-6 py-4 flex items-start justify-between gap-4 ${
                    n.isRead ? 'bg-white' : 'bg-slate-50/80'
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      {!n.isRead && <span className="w-2 h-2 rounded-full bg-red-600" />}
                      <p className="text-sm font-semibold text-slate-900">{n.title}</p>
                      <span className="px-2 py-0.5 rounded text-[10px] uppercase font-semibold bg-slate-100 text-slate-600">
                        {n.type}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{n.message}</p>
                    <div className="flex items-center gap-3 text-[11px] text-slate-400">
                      <span>{n.createdAt ? new Date(n.createdAt).toLocaleString() : ''}</span>
                      {n.entityType === 'Incident' && n.entityId && (
                        <Link to={`/admin/incident/${n.entityId}`} className="text-slate-700 underline">
                          View Incident
                        </Link>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n._id)}
                        className="text-xs font-medium text-slate-700 hover:text-slate-900 underline"
                      >
                        Mark read
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDelete(n._id)}
                      className="text-slate-400 hover:text-red-600 p-1"
                      title="Delete notification"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AdminLayout>
  );
}
