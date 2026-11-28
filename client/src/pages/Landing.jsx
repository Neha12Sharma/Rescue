import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import RoleSwitcher from '../components/RoleSwitcher';
import {
  AlertTriangle,
  ArrowRight,
  Building2,
  CheckCircle2,
  Compass,
  Menu,
  Radio,
  Shield,
  ShieldAlert,
  Siren,
  Users,
  X,
} from 'lucide-react';

const NAV_LINKS = [
  { label: 'Citizen', to: '/citizen/dashboard' },
  { label: 'Responder', to: '/responder/dashboard' },
  { label: 'Hospital', to: '/hospital/dashboard' },
  { label: 'Admin', to: '/admin/login' },
];

const SERVICES = [
  {
    icon: Siren,
    title: 'Emergency Reporting',
    description: 'Submit critical incidents with location and severity in seconds.',
    accent: 'text-red-600 bg-red-50 border-red-100',
  },
  {
    icon: Radio,
    title: 'Responder Dispatch',
    description: 'Route field units to active incidents with live status tracking.',
    accent: 'text-slate-800 bg-slate-100 border-slate-200',
  },
  {
    icon: Building2,
    title: 'Hospital Coordination',
    description: 'Share incoming case details so medical teams prepare ahead of arrival.',
    accent: 'text-blue-600 bg-blue-50 border-blue-100',
  },
  {
    icon: Shield,
    title: 'Command Oversight',
    description: 'Centralized visibility across incidents, responders, and resources.',
    accent: 'text-emerald-600 bg-emerald-50 border-emerald-100',
  },
];

const STEPS = [
  {
    step: '01',
    title: 'Report Incident',
    description: 'Citizens submit emergency details and location from any device.',
  },
  {
    step: '02',
    title: 'Dispatch Units',
    description: 'Coordinators assign available responders and track field updates.',
  },
  {
    step: '03',
    title: 'Coordinate Care',
    description: 'Hospitals receive structured handoff information before arrival.',
  },
];

const CAPABILITIES = [
  {
    icon: Compass,
    title: 'Location-aware routing',
    description: 'Pinpoint incident coordinates for faster field coordination.',
  },
  {
    icon: Users,
    title: 'Unified role portals',
    description: 'Dedicated workspaces for citizens, responders, hospitals, and admins.',
  },
  {
    icon: CheckCircle2,
    title: 'Structured status flow',
    description: 'Clear handoffs from initial report through resolution.',
  },
];

export default function Landing() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 antialiased">
      {/* Navbar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2.5 group">
            <span className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center shadow-sm">
              <ShieldAlert className="w-4 h-4 text-red-500" />
            </span>
            <span className="text-lg font-bold tracking-tight text-slate-900">
              Res<span className="text-red-600">Q</span>
            </span>
          </Link>

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="hover:text-slate-900 transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            <RoleSwitcher />
            <Link
              to="/citizen/report"
              className="inline-flex items-center gap-1.5 text-sm font-semibold bg-red-600 hover:bg-red-700 text-white px-4 py-2 rounded-lg shadow-sm transition-colors"
            >
              Report Emergency
            </Link>
          </div>

          <button
            type="button"
            aria-label="Toggle navigation menu"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
            {NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3 py-2 rounded-lg text-sm font-medium text-slate-700 hover:bg-slate-100 hover:text-slate-900"
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-2 border-t border-slate-100">
              <Link
                to="/citizen/report"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full text-center text-sm font-semibold bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-lg"
              >
                Report Emergency
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {/* Hero Section */}
        <section className="bg-white border-b border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 lg:py-24">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              {/* Left Column */}
              <div className="lg:col-span-6 space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-100 border border-slate-200 text-xs font-medium text-slate-700">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Unified Emergency Coordination
                </div>

                <h1 className="text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]">
                  Coordinated emergency response, when seconds matter.
                </h1>

                <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                  ResQ connects citizens, field responders, hospitals, and dispatch administrators in a single operational workflow.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 pt-1">
                  <Link
                    to="/citizen/report"
                    className="inline-flex items-center justify-center gap-2 bg-red-600 hover:bg-red-700 text-white font-semibold px-6 py-3 rounded-lg shadow-sm transition-colors"
                  >
                    <AlertTriangle className="w-4 h-4" />
                    Report Emergency
                  </Link>
                  <Link
                    to="/citizen/dashboard"
                    className="inline-flex items-center justify-center gap-2 bg-white hover:bg-slate-50 text-slate-800 font-semibold px-6 py-3 rounded-lg border border-slate-300 shadow-sm transition-colors"
                  >
                    Citizen Dashboard
                    <ArrowRight className="w-4 h-4 text-slate-500" />
                  </Link>
                </div>

                <div className="pt-4 border-t border-slate-100 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
                  <span>Role Portals:</span>
                  {NAV_LINKS.map((role) => (
                    <Link
                      key={role.to}
                      to={role.to}
                      className="text-slate-700 hover:text-red-600 transition-colors"
                    >
                      {role.label}
                    </Link>
                  ))}
                </div>
              </div>

              {/* Right Column: Subtle Dispatch & Map Schematic */}
              <div className="lg:col-span-6">
                <div className="relative rounded-2xl border border-slate-200 bg-slate-50 p-4 sm:p-5 shadow-sm">
                  <div className="flex items-center justify-between pb-3 mb-3 border-b border-slate-200/80">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      <span className="text-xs font-semibold text-slate-800 tracking-wide uppercase">
                        Dispatch Network View
                      </span>
                    </div>
                    <span className="text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-0.5 rounded-full">
                      System Ready
                    </span>
                  </div>

                  {/* Stylized Map Canvas */}
                  <div className="relative h-64 sm:h-72 rounded-xl bg-white border border-slate-200 overflow-hidden">
                    <svg
                      viewBox="0 0 480 280"
                      className="w-full h-full"
                      role="img"
                      aria-label="Emergency response coordination map schematic"
                    >
                      <defs>
                        <pattern id="grid" width="32" height="32" patternUnits="userSpaceOnUse">
                          <path
                            d="M 32 0 L 0 0 0 32"
                            fill="none"
                            stroke="#f1f5f9"
                            strokeWidth="1"
                          />
                        </pattern>
                      </defs>
                      <rect width="480" height="280" fill="url(#grid)" />

                      {/* Subtle road / sector lines */}
                      <path
                        d="M 0 180 Q 140 160 250 110 T 480 75"
                        fill="none"
                        stroke="#e2e8f0"
                        strokeWidth="6"
                        strokeLinecap="round"
                      />
                      <path
                        d="M 90 0 L 160 280"
                        fill="none"
                        stroke="#e2e8f0"
                        strokeWidth="4"
                      />
                      <path
                        d="M 310 0 L 270 280"
                        fill="none"
                        stroke="#e2e8f0"
                        strokeWidth="4"
                      />

                      {/* Active coordination route */}
                      <path
                        d="M 118 168 C 175 162, 200 128, 252 114 C 300 100, 330 88, 376 92"
                        fill="none"
                        stroke="#0f172a"
                        strokeWidth="2.5"
                        strokeDasharray="6 5"
                      />

                      {/* Incident Pin */}
                      <circle cx="118" cy="168" r="22" fill="#fee2e2" opacity="0.7" />
                      <circle cx="118" cy="168" r="8" fill="#dc2626" />
                      <circle cx="118" cy="168" r="3" fill="#ffffff" />

                      {/* Responder Node */}
                      <circle cx="252" cy="114" r="14" fill="#e2e8f0" opacity="0.8" />
                      <circle cx="252" cy="114" r="7" fill="#0f172a" />

                      {/* Hospital Node */}
                      <circle cx="376" cy="92" r="16" fill="#dbeafe" opacity="0.8" />
                      <circle cx="376" cy="92" r="7" fill="#2563eb" />
                    </svg>

                    {/* Floating Node Labels */}
                    <div className="absolute bottom-3 left-3 bg-white/95 backdrop-blur border border-slate-200 rounded-lg px-3 py-2 shadow-sm">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-red-600" />
                        <span className="text-xs font-semibold text-slate-900">Incident Pin</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">Citizen location shared</p>
                    </div>

                    <div className="absolute top-3 right-3 bg-white/95 backdrop-blur border border-slate-200 rounded-lg px-3 py-2 shadow-sm">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-blue-600" />
                        <span className="text-xs font-semibold text-slate-900">Hospital Intake</span>
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">Facility coordinated</p>
                    </div>
                  </div>

                  {/* Bottom Status Strip */}
                  <div className="grid grid-cols-3 gap-2.5 mt-3">
                    <div className="bg-white border border-slate-200 rounded-lg px-3 py-2">
                      <p className="text-[11px] font-medium text-slate-500">Citizen</p>
                      <p className="text-xs font-semibold text-slate-900 mt-0.5">Report &amp; Track</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg px-3 py-2">
                      <p className="text-[11px] font-medium text-slate-500">Responder</p>
                      <p className="text-xs font-semibold text-slate-900 mt-0.5">Unit Dispatch</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-lg px-3 py-2">
                      <p className="text-[11px] font-medium text-slate-500">Hospital</p>
                      <p className="text-xs font-semibold text-slate-900 mt-0.5">Care Readiness</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Essential Emergency Services */}
        <section className="py-14 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Essential emergency services
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-2">
                Purpose-built tools for every stage of an active response.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {SERVICES.map((service) => {
                const Icon = service.icon;
                return (
                  <div
                    key={service.title}
                    className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:border-slate-300 transition-colors"
                  >
                    <div
                      className={`w-10 h-10 rounded-lg border flex items-center justify-center mb-4 ${service.accent}`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">
                      {service.title}
                    </h3>
                    <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                      {service.description}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* How ResQ Works */}
        <section className="py-14 sm:py-16 bg-white border-y border-slate-200">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mb-10">
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                How ResQ works
              </h2>
              <p className="text-sm sm:text-base text-slate-600 mt-2">
                A direct three-step workflow from incident report to medical handoff.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {STEPS.map((item) => (
                <div
                  key={item.step}
                  className="bg-slate-50 border border-slate-200 rounded-xl p-6"
                >
                  <span className="inline-flex items-center justify-center text-xs font-bold tracking-wider text-slate-700 bg-white border border-slate-200 rounded-md px-2.5 py-1 mb-4">
                    {item.step}
                  </span>
                  <h3 className="text-base font-semibold text-slate-900">
                    {item.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Platform Capabilities */}
        <section className="py-14 sm:py-16">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-slate-900 rounded-2xl p-6 sm:p-10 text-white">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                <div className="lg:col-span-5">
                  <h2 className="text-2xl font-bold tracking-tight">
                    Built for operational clarity
                  </h2>
                  <p className="text-sm text-slate-300 mt-2 leading-relaxed">
                    Keep every team aligned with clear incident states and role-specific dashboards.
                  </p>
                  <div className="mt-6">
                    <Link
                      to="/citizen/report"
                      className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold px-5 py-2.5 rounded-lg transition-colors"
                    >
                      Report an Incident
                      <ArrowRight className="w-4 h-4" />
                    </Link>
                  </div>
                </div>

                <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {CAPABILITIES.map((cap) => {
                    const Icon = cap.icon;
                    return (
                      <div
                        key={cap.title}
                        className="bg-slate-800/80 border border-slate-700 rounded-xl p-4"
                      >
                        <Icon className="w-5 h-5 text-red-400 mb-3" />
                        <h3 className="text-sm font-semibold text-white">{cap.title}</h3>
                        <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                          {cap.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-slate-100">
            <div className="md:col-span-5 space-y-3">
              <Link to="/" className="inline-flex items-center gap-2.5">
                <span className="w-7 h-7 rounded-lg bg-slate-900 flex items-center justify-center">
                  <ShieldAlert className="w-4 h-4 text-red-500" />
                </span>
                <span className="text-base font-bold tracking-tight text-slate-900">
                  Res<span className="text-red-600">Q</span>
                </span>
              </Link>
              <p className="text-sm text-slate-500 max-w-xs leading-relaxed">
                Coordinated emergency response platform connecting citizens, responders, and hospitals.
              </p>
              <div className="inline-flex items-center gap-2 text-xs font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                Platform Ready
              </div>
            </div>

            <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-8">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3">
                  Citizen
                </h3>
                <ul className="space-y-2.5 text-sm text-slate-600">
                  <li>
                    <Link to="/citizen/report" className="hover:text-slate-900 transition-colors">
                      Report Emergency
                    </Link>
                  </li>
                  <li>
                    <Link to="/citizen/dashboard" className="hover:text-slate-900 transition-colors">
                      Citizen Dashboard
                    </Link>
                  </li>
                  <li>
                    <Link to="/citizen/reports" className="hover:text-slate-900 transition-colors">
                      My Reports
                    </Link>
                  </li>
                </ul>
              </div>

              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3">
                  Operations
                </h3>
                <ul className="space-y-2.5 text-sm text-slate-600">
                  <li>
                    <Link to="/responder/dashboard" className="hover:text-slate-900 transition-colors">
                      Responder Portal
                    </Link>
                  </li>
                  <li>
                    <Link to="/hospital/dashboard" className="hover:text-slate-900 transition-colors">
                      Hospital Portal
                    </Link>
                  </li>
                  <li>
                    <Link to="/admin/login" className="hover:text-slate-900 transition-colors">
                      Admin Console
                    </Link>
                  </li>
                </ul>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-900 mb-3">
                  Quick Action
                </h3>
                <p className="text-xs text-slate-500 leading-relaxed mb-3">
                  Need immediate assistance? Submit an incident report directly.
                </p>
                <Link
                  to="/citizen/report"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600 hover:text-red-700 transition-colors"
                >
                  Report Incident
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          </div>

          <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
            <p>&copy; {new Date().getFullYear()} ResQ. All rights reserved.</p>
            <p>Unified Emergency Response Platform</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
