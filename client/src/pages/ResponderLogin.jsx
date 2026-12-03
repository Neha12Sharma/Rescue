import React, { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Compass,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Radio,
  ShieldAlert,
  User,
} from 'lucide-react';
import { AuthContext } from '../context/AuthContext';

export default function ResponderLogin() {
  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const { login, register } = useContext(AuthContext);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (mode === 'register' && !name.trim()) {
      return setError('Full name is required.');
    }
    if (password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const result = await login(email.trim(), password);
        if (result.success) {
          if (result.user?.role !== 'RESPONDER') {
            setError('This account does not have Responder portal access.');
          } else {
            navigate('/responder/dashboard');
          }
        } else {
          setError(result.message || 'Invalid email or password.');
        }
      } else {
        const result = await register(name.trim(), email.trim(), password, 'RESPONDER');
        if (result.success) {
          navigate('/responder/dashboard');
        } else {
          setError(result.message || 'Unable to register responder account.');
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900 font-sans antialiased">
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
            Field Responder Portal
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

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <div className="w-full max-w-4xl grid grid-cols-1 lg:grid-cols-12 bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
          <div className="lg:col-span-6 bg-slate-900 text-white p-8 sm:p-10 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-800 border border-slate-700 text-[11px] font-semibold tracking-wider uppercase text-slate-200">
                <span className="w-1.5 h-1.5 rounded-full bg-red-500" />
                Field Operations
              </div>
              <h1 className="text-2xl font-bold tracking-tight">Responder Field Portal</h1>
              <p className="text-sm text-slate-300 leading-relaxed">
                Receive emergency dispatches, manage active missions, submit real-time field reports,
                and coordinate hospital transfers and equipment requests.
              </p>
              <div className="pt-4 space-y-3 border-t border-slate-800 text-xs text-slate-300">
                <div className="flex items-center gap-2.5">
                  <Radio className="w-4 h-4 text-red-400 shrink-0" />
                  <span>Step-by-step mission status workflow &amp; dispatch sync</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Compass className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>Interactive incident mapping &amp; external navigation</span>
                </div>
              </div>
            </div>
            <div className="pt-6 mt-6 border-t border-slate-800 flex items-center gap-2 text-xs text-slate-400">
              <Lock className="w-3.5 h-3.5 text-slate-500" />
              <span>Authenticated responders only</span>
            </div>
          </div>

          <div className="lg:col-span-6 p-8 sm:p-10 flex flex-col justify-center bg-white">
            <h2 className="text-xl font-bold text-slate-900 mb-1">
              {mode === 'login' ? 'Responder Sign In' : 'Register Responder'}
            </h2>
            <p className="text-xs text-slate-500 mb-5">
              {mode === 'login'
                ? 'Sign in with your responder credentials to access assigned missions.'
                : 'Create a responder account to receive field dispatches.'}
            </p>

            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg mb-5">
              <button
                type="button"
                onClick={() => { setMode('login'); setError(''); }}
                className={`py-2 text-xs font-semibold rounded-md ${
                  mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => { setMode('register'); setError(''); }}
                className={`py-2 text-xs font-semibold rounded-md ${
                  mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Register
              </button>
            </div>

            {error && (
              <div className="mb-4 px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block mb-1 text-xs font-semibold text-slate-700">Full Name</label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Jordan Blake"
                      className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg text-sm"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block mb-1 text-xs font-semibold text-slate-700">Email</label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="responder@resq.org"
                    className="w-full pl-9 pr-3 py-2.5 border border-slate-300 rounded-lg text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block mb-1 text-xs font-semibold text-slate-700">Password</label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-9 pr-10 py-2.5 border border-slate-300 rounded-lg text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-sm font-semibold rounded-lg transition-colors"
              >
                {submitting ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Responder Account'}
              </button>
            </form>
          </div>
        </div>
      </main>
    </div>
  );
}
