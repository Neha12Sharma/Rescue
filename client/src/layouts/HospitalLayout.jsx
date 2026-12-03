import React, { useContext, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Activity,
  Ambulance,
  ArrowLeft,
  BedDouble,
  BellRing,
  Building2,
  History,
  LogOut,
  Menu,
  ShieldAlert,
  X,
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import RoleSwitcher from '../components/RoleSwitcher';

const HOSPITAL_NAV = [
  { label: 'Hospital ER Dashboard', to: '/hospital/dashboard', icon: Activity },
  { label: 'Incoming Emergency Alerts', to: '/hospital/alerts', icon: BellRing },
  { label: 'Patient Transfer Requests', to: '/hospital/transfers', icon: Ambulance },
  { label: 'Bed & Capacity Management', to: '/hospital/capacity', icon: BedDouble },
  { label: 'Patient Arrival History', to: '/hospital/history', icon: History },
  { label: 'Hospital Profile', to: '/hospital/profile', icon: Building2 },
];

export default function HospitalLayout({ title, subtitle, hospitalName, children }) {
  const { pathname } = useLocation();
  const { user, logout } = useContext(AuthContext);
  const navigate = useNavigate();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/hospital/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full w-64 bg-slate-900 text-slate-200">
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-800">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center">
            <ShieldAlert className="w-4 h-4 text-red-500" />
          </span>
          <span className="text-base font-bold tracking-tight text-white">
            Res<span className="text-red-500">Q</span>
            <span className="text-xs font-normal text-slate-400 ml-1.5">Hospital</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={() => setSidebarOpen(false)}
          className="lg:hidden p-1 text-slate-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto">
        {HOSPITAL_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-red-400' : 'text-slate-400'}`} />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-3">
        <div className="text-xs space-y-0.5">
          <p className="font-medium text-white truncate">
            {hospitalName || user?.name || 'Hospital ER'}
          </p>
          <p className="text-slate-400 truncate">
            {user?.email || 'Medical Coordination'}
          </p>
        </div>

        <Link
          to="/"
          className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Public Portal
        </Link>

        {user && (
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Sign out
          </button>
        )}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900 font-sans antialiased">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block shrink-0">{sidebarContent}</aside>

      {/* Mobile Sidebar */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setSidebarOpen(false)} />
          <div className="relative z-50">{sidebarContent}</div>
        </div>
      )}

      {/* Light Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              aria-label="Open hospital menu"
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">{title}</h1>
              {subtitle && (
                <p className="text-xs text-slate-500 truncate hidden sm:block">{subtitle}</p>
              )}
            </div>
          </div>

          <RoleSwitcher />
        </header>

        <main className="flex-1 p-4 sm:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
