import React, { useState } from 'react';
import trainJourneyImg from '../assets/images/rail_care_train_journey_1792164300619.jpg';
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
      setError('All fields are required. Please complete the form.');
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
      setError('Passwords do not match. Please verify your password entry.');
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
        setError(res?.message || 'Registration could not be completed. Please check your details.');
      }
    } catch (err: any) {
      setError(err?.message || 'Registration could not connect to server. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-8 sm:py-12 px-4 sm:px-6">
      
      {/* Back Button */}
      <div className="mb-4">
        <button
          onClick={onBack || (() => onNavigate('landing'))}
          className="inline-flex items-center gap-2 text-xs font-bold text-zinc-200 hover:text-white bg-[#111114] px-3.5 py-2 rounded-xl border border-zinc-800 hover:border-blue-500/60 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-blue-400" />
          <span>Back</span>
        </button>
      </div>

      {/* Split-Screen Container */}
      <div className="bg-[#111114] rounded-3xl border border-zinc-800 overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        
        {/* Left Side: Brand Visual */}
        <div className="lg:col-span-5 bg-[#16161B] p-8 lg:p-10 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-zinc-800">
          <div>
            <div className="flex items-center gap-2.5 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600/20 to-red-600/20 border border-blue-500/45 text-blue-400 flex items-center justify-center">
                <Train className="w-5 h-5" />
              </div>
              <div>
                <span className="font-black text-xl text-white tracking-tight"><span className="text-blue-400">VYOM</span> <span className="text-red-500">RATH</span></span>
                <p className="text-[10px] text-zinc-400 font-medium">Passenger Network</p>
              </div>
            </div>

            <h2 className="text-2xl sm:text-3xl font-black text-white leading-snug tracking-tight mb-3">
              Fast Booking.<br />
              <span className="text-red-500">Coach Assistance.</span><br />
              Direct to Berth.
            </h2>

            <p className="text-xs text-zinc-400 leading-relaxed mb-6">
              Create your passenger profile to book railway gig workers at upcoming stations, share your berth coordinates, and track worker arrivals in real time.
            </p>
          </div>

          <div className="rounded-2xl overflow-hidden border border-zinc-800 mt-4">
            <img
              src={trainJourneyImg}
              onError={(e) => {
                const target = e.currentTarget;
                if (target.src !== '/images/rail_care_train_journey.jpg') {
                  target.src = '/images/rail_care_train_journey.jpg';
                }
              }}
              alt="Passenger Train at station"
              referrerPolicy="no-referrer"
              className="w-full h-44 object-cover object-center brightness-90"
            />
            <div className="bg-[#0B0B0E] text-white p-3 text-[11px] font-semibold flex items-center justify-between border-t border-zinc-800">
              <span className="text-red-400">Passenger Registration</span>
              <span className="text-blue-400">Instant Access</span>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-800 text-[11px] text-zinc-400">
            Safe, verified, and interconnected station gig workforce platform.
          </div>
        </div>

        {/* Right Side: Form */}
        <div className="lg:col-span-7 p-8 sm:p-10 bg-[#111114]">
          <div className="mb-6">
            <div className="text-xs font-bold text-red-400 uppercase tracking-wider mb-1">
              CREATE PASSENGER ACCOUNT
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-white">
              Passenger Registration
            </h1>
            <p className="text-xs text-zinc-400 mt-1">
              Fill in your details to begin booking station gig worker services.
            </p>
          </div>

          {error && (
            <div className="mb-5 p-3.5 rounded-xl bg-red-950/50 border border-red-700/60 text-xs text-red-300 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-500" />
              <div className="font-medium">{error}</div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="reg-full-name" className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                Full Name <span className="text-red-500">*</span>
              </label>
              <input
                id="reg-full-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-500 transition text-zinc-100 placeholder:text-zinc-500"
                required
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-email" className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  id="reg-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-500 transition text-zinc-100 placeholder:text-zinc-500"
                  required
                />
              </div>

              <div>
                <label htmlFor="reg-mobile" className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <input
                  id="reg-mobile"
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="10-digit mobile"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-500 transition text-zinc-100 placeholder:text-zinc-500"
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="reg-password" className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="reg-password"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 4 characters"
                    className="w-full px-3.5 py-2.5 pr-10 text-sm bg-[#18181D] border border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-500 transition text-zinc-100 placeholder:text-zinc-500"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-3 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="reg-confirm-password" className="block text-xs font-bold text-zinc-300 mb-1.5 uppercase tracking-wider">
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <input
                  id="reg-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-type password"
                  className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-500 transition text-zinc-100 placeholder:text-zinc-500"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 px-4 bg-red-600 hover:bg-red-700 text-white text-sm font-extrabold rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 mt-4 ${
                loading ? 'opacity-70 cursor-not-allowed' : ''
              }`}
            >
              <UserPlus className="w-4 h-4" />
              <span>{loading ? 'Registering Account...' : 'Create Passenger Account'}</span>
            </button>
          </form>

          <div className="mt-8 pt-6 border-t border-zinc-800 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
            <span className="text-zinc-400">Already have a passenger account?</span>
            <button
              onClick={() => onNavigate('login')}
              className="text-red-400 font-bold hover:text-red-300 hover:underline cursor-pointer"
            >
              Sign In &rarr;
            </button>
          </div>

          <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between text-xs text-zinc-400">
            <span>Are you a railway worker?</span>
            <button
              onClick={() => onNavigate('worker-register')}
              className="text-blue-400 font-bold hover:text-blue-300 hover:underline cursor-pointer"
            >
              Register as Worker &rarr;
            </button>
          </div>

        </div>
      </div>
    </div>
  );
};
