import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ChevronDown } from 'lucide-react';

const ROLE_ROUTES = {
  Citizen: '/citizen/dashboard',
  Admin: '/admin/dashboard',
  Responder: '/responder/dashboard',
  Hospital: '/hospital/dashboard',
};

function getCurrentRole(pathname) {
  if (pathname.startsWith('/admin')) return 'Admin';
  if (pathname.startsWith('/responder')) return 'Responder';
  if (pathname.startsWith('/hospital')) return 'Hospital';
  return 'Citizen';
}

export default function RoleSwitcher({ dark = false }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const currentRole = getCurrentRole(pathname);

  const handleChange = (e) => {
    const target = ROLE_ROUTES[e.target.value];
    if (target) navigate(target);
  };

  return (
    <div className="relative inline-flex items-center">
      <select
        aria-label="Select role portal"
        value={currentRole}
        onChange={handleChange}
        className={
          dark
            ? 'appearance-none bg-slate-800 text-slate-100 border border-slate-700 rounded-lg pl-3 pr-8 py-1.5 text-sm font-medium cursor-pointer hover:border-slate-600 focus:outline-none focus:ring-2 focus:ring-red-500 transition-colors'
            : 'appearance-none bg-white text-slate-700 border border-slate-300 rounded-lg pl-3 pr-8 py-1.5 text-sm font-medium cursor-pointer hover:border-slate-400 focus:outline-none focus:ring-2 focus:ring-[#111827] transition-colors'
        }
      >
        <option value="Citizen">Citizen</option>
        <option value="Admin">Admin</option>
        <option value="Responder">Responder</option>
        <option value="Hospital">Hospital</option>
      </select>
      <ChevronDown
        className={`w-4 h-4 pointer-events-none absolute right-2.5 ${
          dark ? 'text-slate-400' : 'text-slate-500'
        }`}
      />
    </div>
  );
}
