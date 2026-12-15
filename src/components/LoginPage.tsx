import React, { useState, useEffect } from 'react';
import { getWorkerSkillImage } from '../data/serviceVisuals';
import { ViewMode } from '../types';
import { LogIn, AlertCircle, Eye, EyeOff, CheckCircle2, ArrowLeft, Train } from 'lucide-react';

interface LoginPageProps {
  initialEmail?: string;
  onLogin: (
    email: string,
    password: string
  ) =>
    | Promise<{ success: boolean; message: string; isAdmin?: boolean }>
    | { success: boolean; message: string; isAdmin?: boolean };
  onNavigate: (view: ViewMode) => void;
  onBack?: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  initialEmail = '',
  onLogin,
  onNavigate,
  onBack,
}) => {
  const [email, setEmail] = useState(initialEmail);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const heroImg = getWorkerSkillImage('General Passenger & Luggage Assistance Worker');

  useEffect(() => {
    if (initialEmail) {
      setEmail(initialEmail);
    }
  }, [initialEmail]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = (email || '').trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await Promise.resolve(onLogin(cleanEmail, password));
      if (res && res.success) {
        onNavigate('user-dashboard');
      } else {
        setError(res?.message || 'Invalid email or password.');
      }
    } catch (err: any) {
      setError(err?.message || 'Sign in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 sm:py-10 px-4 sm:px-6">
      <div className="mb-4">
        <button
          onClick={onBack || (() => onNavigate('landing'))}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-blue-700 bg-white px-3.5 py-2 rounded-xl border border-slate-200 transition cursor-pointer shadow-xs"
        >
          <ArrowLeft className="w-4 h-4 text-blue-600" />
          <span>Back</span>
        </button>
      </div>

      <div className="bg-white/95 rounded-3xl border border-slate-200 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 bg-blue-50/70 p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-200">
          <div>
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center">
                <Train className="w-5 h-5" />
              </div>
              <div>
                <span className="font-black text-xl tracking-tight">
                  <span className="text-blue-700">VYOM</span> <span className="text-orange-600">RATH</span>
                </span>
                <p className="text-[10px] text-slate-600 font-semibold">Passenger Assistance</p>
              </div>
            </div>

            <h2 className="text-2xl font-black text-slate-900 leading-snug tracking-tight mb-2">
              Help At Your Coach.
            </h2>

            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Sign in to lodge grievances, use AI voice reporting, or book verified specialists to your berth.
            </p>
          </div>

          <div className="rounded-2xl overflow-hidden border border-slate-200 mt-2">
            <img src={heroImg} alt="Passenger railway assistance" className="w-full h-44 object-cover" />
          </div>
        </div>

        <div className="lg:col-span-7 p-8 sm:p-10 bg-white">
          <div className="mb-6">
            <div className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-1">
              PASSENGER ACCESS
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Passenger Sign In
            </h1>
          </div>

          {initialEmail && (
            <div className="mb-4 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2.5 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>Account ready! Enter your password below.</span>
            </div>
          )}

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1.5">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
                <span className="font-semibold">{error}</span>
              </div>
              {error.toLowerCase().includes('register') && (
                <button
                  type="button"
                  onClick={() => onNavigate('register')}
                  className="text-xs font-bold text-orange-600 underline cursor-pointer pl-6"
                >
                  Create a new passenger account &rarr;
                </button>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="passenger-login-email" className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Email Address <span className="text-rose-600">*</span>
              </label>
              <input
                id="passenger-login-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-900 placeholder:text-slate-400"
                required
                autoFocus={!initialEmail}
              />
            </div>

            <div>
              <label htmlFor="passenger-login-password" className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Password <span className="text-rose-600">*</span>
              </label>
              <div className="relative">
                <input
                  id="passenger-login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 pr-10 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-900 placeholder:text-slate-400"
                  required
                  autoFocus={Boolean(initialEmail)}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-3 text-slate-500 hover:text-slate-900 cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 px-4 bg-orange-600 hover:bg-orange-700 text-white text-sm font-extrabold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer ${
                loading ? 'opacity-70 cursor-not-allowed' : ''
              }`}
            >
              <LogIn className="w-4 h-4" />
              <span>{loading ? 'Signing In...' : 'Sign In as Passenger'}</span>
            </button>
          </form>

          <div className="mt-7 pt-5 border-t border-slate-200 flex items-center justify-between text-xs">
            <span className="text-slate-600">New passenger?</span>
            <button
              onClick={() => onNavigate('register')}
              className="text-orange-600 font-bold hover:underline cursor-pointer"
            >
              Create Account &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
