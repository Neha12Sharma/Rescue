import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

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
    <select
      aria-label="Select role portal"
      value={currentRole}
      onChange={handleChange}
      className={
        dark
          ? 'bg-slate-800 text-slate-100 border border-slate-700 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-red-500'
          : 'bg-white text-slate-700 border border-slate-300 rounded-lg px-3 py-1.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-slate-900'
      }
    >
      <option value="Citizen">Citizen</option>
      <option value="Admin">Admin</option>
      <option value="Responder">Responder</option>
      <option value="Hospital">Hospital</option>
    </select>
  );
}
