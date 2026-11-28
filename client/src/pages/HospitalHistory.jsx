import React, { useContext, useEffect, useState } from 'react';
import { History, Search } from 'lucide-react';
import HospitalLayout from '../layouts/HospitalLayout';
import { AuthContext } from '../context/AuthContext';
import { getHospitalArrivalHistory } from '../services/hospitalService';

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
        <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between bg-[#0B1120] border border-slate-800 rounded-xl p-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by transfer ID or incident type..."
              className="w-full bg-slate-900 border border-slate-700 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-200 placeholder:text-slate-500"
            />
          </div>
          <select
            value={outcomeFilter}
            onChange={(e) => setOutcomeFilter(e.target.value)}
            className="bg-slate-900 border border-slate-700 rounded-lg px-3 py-2 text-xs font-medium text-slate-200"
          >
            <option value="All">All Outcomes</option>
            <option value="Arrived">Arrived</option>
            <option value="Completed">Completed</option>
            <option value="Declined">Declined</option>
          </select>
        </div>

        {error && (
          <div className="bg-red-950/60 border border-red-800 text-red-200 rounded-xl px-4 py-3 text-sm">
            {error}
          </div>
        )}

        <div className="bg-[#0B1120] border border-slate-800 rounded-xl overflow-hidden">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-400">Loading history...</div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center space-y-2">
              <History className="w-7 h-7 text-slate-600 mx-auto" />
              <p className="text-sm font-medium text-slate-300">No patient arrival records</p>
              <p className="text-xs text-slate-500">
                Completed and past transfers will appear here.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 bg-slate-900/60 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="px-5 py-3">Transfer ID</th>
                    <th className="px-5 py-3">Incident</th>
                    <th className="px-5 py-3">Arrival / Update Time</th>
                    <th className="px-5 py-3">Patients</th>
                    <th className="px-5 py-3">Receiving Hospital</th>
                    <th className="px-5 py-3">Outcome</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800 text-sm">
                  {filtered.map((item) => (
                    <tr key={item._id} className="hover:bg-slate-900/40">
                      <td className="px-5 py-4 font-mono text-xs text-slate-300">
                        TR-{item._id.slice(-6).toUpperCase()}
                      </td>
                      <td className="px-5 py-4 text-white font-medium">
                        {item.incidentId?.type || 'Emergency'}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-400">
                        {new Date(item.arrivedAt || item.updatedAt).toLocaleString()}
                      </td>
                      <td className="px-5 py-4 text-xs text-slate-300">{item.patientCount}</td>
                      <td className="px-5 py-4 text-xs text-slate-300">
                        {item.hospitalId?.name || 'This Facility'}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            item.status === 'Declined'
                              ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                              : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                          }`}
                        >
                          {item.status}
                        </span>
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
