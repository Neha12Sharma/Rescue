import React, { useState, useContext } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  Building2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldAlert,
  User,
  Users,
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

export default function AdminLogin() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login, register } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleModeChange = (nextMode) => {
    setMode(nextMode);
    setError('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (mode === 'register' && !name.trim()) {
      setError('Full name is required.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const result = await login(email.trim(), password);
        if (result.success) {
          if (result.user?.role && result.user.role !== 'ADMIN') {
            setError('This account does not have Administrator privileges.');
          } else {
            navigate('/admin/dashboard');
          }
        } else {
          setError(result.message || 'Invalid email or password.');
        }
      } else {
        const result = await register(name.trim(), email.trim(), password, 'ADMIN');
        if (result.success) {
          navigate('/admin/dashboard');
        } else {
          setError(result.message || 'Unable to create administrator account.');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans antialiased">
      {/* Minimal Admin-Specific Header */}
      <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-8 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Link to="/" className="flex items-center gap-2.5">
            <span className="w-8 h-8 rounded-lg bg-slate-900 flex items-center justify-center">
              <ShieldAlert className="w-4 h-4 text-red-500" />
            </span>
            <span className="text-base font-bold tracking-tight text-slate-900">
              Res<span className="text-red-600">Q</span>
            </span>
          </Link>
          <span className="hidden sm:inline-block h-4 w-px bg-slate-200" />
          <span className="hidden sm:inline-block text-xs font-medium text-slate-500">
            Command Portal
          </span>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Back to Public Portal
        </Link>
      </header>

      {/* Split-Screen Content */}
      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          {/* Left Panel: Emergency Operations Visual & Capabilities */}
          <div className="lg:col-span-6 bg-slate-900 text-white p-8 sm:p-10 lg:p-12 flex flex-col justify-between relative overflow-hidden">
            {/* Subtle structural grid background */}
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #94a3b8 1px, transparent 1px), linear-gradient(to bottom, #94a3b8 1px, transparent 1px)',
                backgroundSize: '32px 32px',
              }}
            />

            <div className="relative space-y-6">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-[11px] font-semibold tracking-wider uppercase text-slate-200">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                Emergency Operations
              </div>

              <div className="space-y-3">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white">
                  Emergency Operations Center
                </h1>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Centralized command workspace for verifying incoming incident reports,
                  coordinating field responders, and managing hospital intake capacity.
                </p>
              </div>

              <div className="pt-4 space-y-4 border-t border-slate-800">
                <div className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Activity className="w-4 h-4 text-red-400" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Incident Triage &amp; Lifecycle
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                      Verify reports, assign severity levels, and track response progress from
                      intake to resolution.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Users className="w-4 h-4 text-slate-300" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Responder &amp; Resource Dispatch
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                      Allocate available field units and emergency equipment with conflict-free
                      assignment controls.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <div className="w-8 h-8 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0 mt-0.5">
                    <Building2 className="w-4 h-4 text-slate-300" />
                  </div>
                  <div>
                    <h2 className="text-sm font-semibold text-white">
                      Hospital Capacity Coordination
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed">
                      Monitor live bed availability, ICU readiness, and incoming patient transfers.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative pt-8 mt-8 border-t border-slate-800 flex items-center gap-2 text-xs text-slate-400">
              <Lock className="w-3.5 h-3.5 text-slate-500" />
              <span>Authorized command personnel only</span>
            </div>
          </div>

          {/* Right Panel: Sign In / Register Form */}
          <div className="lg:col-span-6 p-8 sm:p-10 lg:p-12 flex flex-col justify-center bg-white">
            <div className="mb-6">
              <h2 className="text-xl font-bold text-slate-900">
                {mode === 'login' ? 'Sign in to Command' : 'Register Administrator'}
              </h2>
              <p className="text-xs text-slate-500 mt-1">
                {mode === 'login'
                  ? 'Enter your administrator credentials to access the operations dashboard.'
                  : 'Create a new administrator account for emergency command access.'}
              </p>
            </div>

            {/* Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-6 border border-slate-200/70">
              <button
                type="button"
                onClick={() => handleModeChange('login')}
                className={`py-2 text-xs font-semibold rounded-md transition-all ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => handleModeChange('register')}
                className={`py-2 text-xs font-semibold rounded-md transition-all ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Register
              </button>
            </div>

            {error && (
              <div
                role="alert"
                className="mb-5 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700 flex items-start gap-2"
              >
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block mb-1.5 text-xs font-semibold text-slate-700" htmlFor="name">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      id="name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Alex Morgan"
                      className="w-full pl-9 pr-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block mb-1.5 text-xs font-semibold text-slate-700" htmlFor="email">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="commander@resq.org"
                    className="w-full pl-9 pr-3.5 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                  />
                </div>
              </div>

              <div>
                <label
                  className="block mb-1.5 text-xs font-semibold text-slate-700"
                  htmlFor="password"
                >
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2.5 border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {mode === 'register' && (
                  <p className="mt-1.5 text-[11px] text-slate-500">
                    Minimum 6 characters required.
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-60 rounded-lg transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-slate-900 mt-2"
              >
                {submitting
                  ? mode === 'login'
                    ? 'Signing in...'
                    : 'Creating account...'
                  : mode === 'login'
                  ? 'Sign In to Operations'
                  : 'Create Admin Account'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
