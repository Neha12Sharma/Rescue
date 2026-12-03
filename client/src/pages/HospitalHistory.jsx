import React, { useContext, useEffect, useState } from 'react';
import { History, Search } from 'lucide-react';
import HospitalLayout from '../layouts/HospitalLayout';
import { AuthContext } from '../context/AuthContext';
import { getHospitalArrivalHistory } from '../services/hospitalService';
import { StatusBadge } from '../components/StatusBadge';

export default function HospitalHistory() {
  const { token } = useContext(AuthContext);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState('All');

  useEffect(() => {
    setLoading(true);
    getHospitalArrivalHistory(token)
      .then((res) => setHistory(Array.isArray(res) ? res : []))
      .catch((err) => setError(err.response?.data?.message || 'Unable to load arrival history.'))
      .finally(() => setLoading(false));
  }, [token]);

  const filtered = history.filter((item) => {
    const matchesOutcome = outcomeFilter === 'All' || item.status === outcomeFilter;
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      item._id.toLowerCase().includes(q) ||
      (item.incidentId?.type || '').toLowerCase().includes(q) ||
      (item.hospitalId?.name || '').toLowerCase().includes(q);
    return matchesOutcome && matchesSearch;
  });

  return (
    <HospitalLayout
      title="Patient Arrival History"
      subtitle="Completed, arrived, and declined transfer records"
    >
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by transfer ID or incident type..."
              className="w-full bg-white border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-900 placeholder:text-slate-400"
            />
          </div>
          <select
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            className="bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-800"
          >
            <option value="All">All Outcomes</option>
            <option value="Arrived">Arrived</option>
            <option value="Completed">Completed</option>
            <option value="Declined">Declined</option>
          </select>
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-lg px-4 py-2.5 text-xs font-medium">
            {error}
          </div>
        )}

        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-sm text-slate-500">Loading history...</div>
          ) : filtered.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <History className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-medium text-slate-700">No patient arrival records</p>
              <p className="text-xs text-slate-500">
                Completed and past transfers will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th className="px-5 py-3">Transfer ID</th>
                    <th className="px-5 py-3">Incident</th>
                    <th className="px-5 py-3">Arrival / Update Time</th>
                    <th className="px-5 py-3">Patients</th>
                    <th className="px-5 py-3">Receiving Hospital</th>
                    <th className="px-5 py-3">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-50">
                      <td className="px-5 py-3.5 font-mono text-xs text-slate-500">
                        TR-{item._id.slice(-6).toUpperCase()}
                      </td>
                      <td className="px-5 py-3.5 text-slate-900 font-semibold">
                        {item.incidentId?.type || 'Emergency'}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-500">
                        {new Date(item.arrivedAt || item.updatedAt).toLocaleString()}
                      </td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">{item.patientCount}</td>
                      <td className="px-5 py-3.5 text-xs text-slate-600">
                        {item.hospitalId?.name || 'This Facility'}
                      </td>
                      <td className="px-5 py-3.5">
                        <StatusBadge value={item.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </HospitalLayout>
  );
}
