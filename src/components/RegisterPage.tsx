import React, { useState } from 'react';
import { getWorkerSkillImage } from '../data/serviceVisuals';
import { ViewMode, User } from '../types';
import { ArrowLeft, AlertCircle, Train, Eye, EyeOff, UserPlus } from 'lucide-react';

interface RegisterPageProps {
  onRegister: (
    newUser: Omit<User, 'id'>,
    password: string
  ) => Promise<{ success: boolean; message: string }> | { success: boolean; message: string };
  onNavigate: (view: ViewMode) => void;
  onBack?: () => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({ onRegister, onNavigate, onBack }) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const heroImg = getWorkerSkillImage('Coach Cleaning & Housekeeping Worker');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanEmail = email.trim().toLowerCase();
    const rawMobile = mobile.replace(/\D/g, '');
    let cleanMobile = rawMobile;
    if (rawMobile.length === 12 && rawMobile.startsWith('91')) {
      cleanMobile = rawMobile.slice(2);
    } else if (rawMobile.length === 11 && rawMobile.startsWith('0')) {
      cleanMobile = rawMobile.slice(1);
    }

    if (!fullName.trim() || !cleanEmail || !cleanMobile || !password || !confirmPassword) {
      setError('All fields are required.');
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(cleanEmail)) {
      setError('Please provide a valid email address.');
      return;
    }

    if (cleanMobile.length !== 10) {
      setError('Please provide a valid 10-digit mobile number.');
      return;
    }

    if (password.length < 4) {
      setError('Password must contain at least 4 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      const res = await Promise.resolve(
        onRegister(
          {
            fullName: fullName.trim(),
            email: cleanEmail,
            mobile: cleanMobile,
            isAdmin: false,
          },
          password
        )
      );

      if (res && res.success) {
        onNavigate('login');
      } else {
        setError(res?.message || 'Registration failed.');
      }
    } catch (err: any) {
      setError(err?.message || 'Registration error.');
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
        <div className="lg:col-span-5 bg-orange-50/70 p-8 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-200">
          <div>
            <div className="flex items-center gap-2.5 mb-5">
              <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center">
                <Train className="w-5 h-5" />
              </div>
              <div>
                <span className="font-black text-xl tracking-tight">
                  <span className="text-blue-700">VYOM</span> <span className="text-orange-600">RATH</span>
                </span>
                <p className="text-[10px] text-slate-600 font-semibold">Passenger Network</p>
              </div>
            </div>

            <h2 className="text-2xl font-black text-slate-900 leading-snug tracking-tight mb-2">
              Direct Berth Service.
            </h2>

            <p className="text-xs text-slate-600 leading-relaxed mb-4">
              Register to file grievances, book platform technicians, and track resolution live.
            </p>
          </div>

          <div className="rounded-2xl overflow-hidden border border-slate-200 mt-2">
            <img src={heroImg} alt="Clean coach attendant" className="w-full h-44 object-cover" />
          </div>
        </div>

        <div className="lg:col-span-7 p-8 sm:p-10 bg-white">
          <div className="mb-6">
            <div className="text-xs font-bold text-orange-600 uppercase tracking-wider mb-1">
              CREATE ACCOUNT
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
              Passenger Registration
            </h1>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
              <div className="font-medium">{error}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-full-name" className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                Full Name <span className="text-rose-600">*</span>
              </label>
              <input
                id="reg-full-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-900 placeholder:text-slate-400"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-email" className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Email Address <span className="text-rose-600">*</span>
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-900 placeholder:text-slate-400"
                  required
                />
              </div>

              <div>
                <label htmlFor="reg-mobile" className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Mobile Number <span className="text-rose-600">*</span>
                </label>
                <input
                  id="reg-mobile"
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="10-digit mobile"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-900 placeholder:text-slate-400"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-password" className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Password <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 4 characters"
                    className="w-full px-3.5 py-2.5 pr-10 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-900 placeholder:text-slate-400"
                    required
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

              <div>
                <label htmlFor="reg-confirm-password" className="block text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wider">
                  Confirm Password <span className="text-rose-600">*</span>
                </label>
                <input
                  id="reg-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-type password"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-orange-500 text-slate-900 placeholder:text-slate-400"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 px-4 bg-orange-600 hover:bg-orange-700 text-white text-sm font-extrabold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer ${
                loading ? 'opacity-70 cursor-not-allowed' : ''
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>{loading ? 'Registering...' : 'Create Passenger Account'}</span>
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-200 flex items-center justify-between text-xs">
            <span className="text-slate-600">Already registered?</span>
            <button
              onClick={() => onNavigate('login')}
              className="text-orange-600 font-bold hover:underline cursor-pointer"
            >
              Sign In &rarr;
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
