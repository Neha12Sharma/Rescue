import React, { useContext, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, Loader2, ShieldAlert } from 'lucide-react';
import { AuthContext } from '../context/AuthContext';
import RoleSwitcher from '../components/RoleSwitcher';

export default function HospitalLogin() {
  const { login, register } = useContext(AuthContext);
  const navigate = useNavigate();

  const [mode, setMode] = useState('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const res =
      mode === 'login'
        ? await login(email, password)
        : await register(name, email, password, 'HOSPITAL');

    setLoading(false);

    if (!res.success) {
      setError(res.message || 'Authentication failed');
      return;
    }

    if (res.user?.role !== 'HOSPITAL') {
      setError('This portal requires a HOSPITAL account.');
      return;
    }

    navigate('/hospital/dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#0F172A] text-slate-100 antialiased">
      <header className="h-16 bg-[#0B1120] border-b border-slate-800 px-4 sm:px-8 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-blue-600/20 border border-blue-500/30 flex items-center justify-center">
            <ShieldAlert className="w-4 h-4 text-blue-400" />
          </span>
          <span className="text-lg font-bold tracking-tight text-white">
            Res<span className="text-red-500">Q</span>
          </span>
        </Link>
        <RoleSwitcher dark />
      </header>

      <div className="flex-1 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white text-slate-900 rounded-2xl border border-slate-200 shadow-lg p-7 space-y-6">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center">
              <Building2 className="w-5 h-5 text-blue-600" />
            </span>
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {mode === 'login' ? 'Hospital ER Sign In' : 'Register Hospital Account'}
              </h1>
              <p className="text-xs text-slate-500">
                Authorized medical facility access only
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 bg-slate-100 p-1 rounded-lg text-xs font-semibold">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`py-2 rounded-md transition-colors ${
                mode === 'login' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`py-2 rounded-md transition-colors ${
                mode === 'register' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
              }`}
            >
              Register Hospital
            </button>
          </div>

          {error && (
            <div className="px-3.5 py-2.5 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Hospital / Coordinator Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. City General Hospital"
                  className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="er@hospital.org"
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full border border-slate-300 rounded-lg px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full inline-flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold py-2.5 rounded-lg transition-colors disabled:opacity-60"
            >
              {loading && <Loader2 className="w-4 h-4 animate-spin" />}
              {mode === 'login' ? 'Sign In to ER Portal' : 'Create Hospital Account'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
