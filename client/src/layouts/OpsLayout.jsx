import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import RoleSwitcher from '../components/RoleSwitcher';

export default function OpsLayout({ title, navItems = [], children }) {
  const { pathname } = useLocation();

  return (
    <div className="min-h-screen flex flex-col bg-slate-950 text-slate-100 antialiased">
      <header className="border-b border-slate-800 bg-slate-900/90 backdrop-blur">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-6">
            <Link to="/" className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center">
                <ShieldAlert className="w-4 h-4 text-red-500" />
              </span>
              <span className="text-base font-bold tracking-tight text-white">
                Res<span className="text-red-500">Q</span>
              </span>
            </Link>

            {navItems.length > 0 && (
              <nav className="hidden sm:flex items-center gap-5 text-sm font-medium">
                {navItems.map((item) => {
                  const active = pathname === item.to;
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={
                        active
                          ? 'text-white font-semibold'
                          : 'text-slate-400 hover:text-white transition-colors'
                      }
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-3">
            <span className="hidden md:inline-block text-xs font-medium text-slate-400">
              {title}
            </span>
            <RoleSwitcher dark />
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
