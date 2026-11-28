import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AlertTriangle, FileText, LayoutDashboard, Menu, Send, ShieldAlert, X } from 'lucide-react';
import RoleSwitcher from '../components/RoleSwitcher';

const PUBLIC_NAV = [
  { label: 'Dashboard', to: '/citizen/dashboard', icon: LayoutDashboard },
  { label: 'My Reports', to: '/citizen/reports', icon: FileText },
  { label: 'Report Emergency', to: '/citizen/report', icon: AlertTriangle },
];

export default function PublicLayout({ children }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#111827] antialiased">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200 shadow-sm">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <span className="w-9 h-9 rounded-xl bg-[#111827] flex items-center justify-center shadow-sm">
              <ShieldAlert className="w-5 h-5 text-[#DC2626]" />
            </span>
            <span className="text-xl font-bold tracking-tight text-[#111827]">
              Res<span className="text-[#DC2626]">Q</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 h-full">
            {PUBLIC_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  className={`inline-flex items-center gap-2 h-full border-b-2 px-1 text-sm font-medium transition-colors ${
                    active
                      ? 'border-[#DC2626] text-[#111827] font-semibold'
                      : 'border-transparent text-slate-600 hover:text-[#111827] hover:border-slate-300'
                  }`}
                >
                  <Icon className={`w-4 h-4 ${active ? 'text-[#DC2626]' : 'text-slate-400'}`} />
                  {item.label}
                </Link>
              );
            })}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <RoleSwitcher />
            <Link
              to="/citizen/report"
              className="inline-flex items-center gap-1.5 bg-[#DC2626] hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-red-500 focus:ring-offset-2 text-white text-sm font-semibold px-4 py-2 rounded-lg shadow-sm transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              Report Emergency
            </Link>
          </div>

          <button
            type="button"
            aria-label="Toggle menu"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-[#111827]"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2 shadow-lg">
            {PUBLIC_NAV.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm font-medium ${
                    active
                      ? 'bg-red-50 text-[#DC2626] font-semibold'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </Link>
              );
            })}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
              <span className="text-xs font-medium text-slate-500">Role Portal</span>
              <RoleSwitcher />
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>
    </div>
  );
}
