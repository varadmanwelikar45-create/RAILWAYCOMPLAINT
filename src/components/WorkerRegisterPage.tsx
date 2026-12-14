import React, { useState } from 'react';
import { ViewMode, Worker, WorkerSkillCategory } from '../types';
import { WORKER_SKILL_CATEGORIES, RAILWAY_STATIONS } from '../data/mockData';
import { Briefcase, ArrowLeft, AlertCircle, Shield, Eye, EyeOff, LogIn, Train, CheckCircle2 } from 'lucide-react';
import trainJourneyImg from '../assets/images/rail_care_train_journey_1792164300619.jpg';

interface WorkerRegisterPageProps {
  onWorkerRegister: (workerData: {
    fullName: string;
    email: string;
    mobile: string;
    password: string;
    skillCategory: WorkerSkillCategory;
    stationCode: string;
    stationName: string;
    city: string;
    experienceYears: number;
  }) => Promise<{ success: boolean; message: string; worker?: Worker }> | { success: boolean; message: string; worker?: Worker };
  onNavigate: (view: ViewMode) => void;
  onBack?: () => void;
}

export const WorkerRegisterPage: React.FC<WorkerRegisterPageProps> = ({
  onWorkerRegister,
  onNavigate,
  onBack,
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [skillCategory, setSkillCategory] = useState<WorkerSkillCategory>(WORKER_SKILL_CATEGORIES[0]);
  const [stationCode, setStationCode] = useState<string>(RAILWAY_STATIONS[0].code);
  const [experienceYears, setExperienceYears] = useState<number>(3);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const selectedStation = RAILWAY_STATIONS.find((s) => s.code === stationCode) || RAILWAY_STATIONS[0];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!fullName.trim() || !email.trim() || !mobile.trim() || !password.trim()) {
      setError('Please fill in all required worker registration fields.');
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }

    const rawDigits = mobile.replace(/\D/g, '');
    let cleanMobile = rawDigits;
    if (rawDigits.length === 12 && rawDigits.startsWith('91')) {
      cleanMobile = rawDigits.slice(2);
    } else if (rawDigits.length === 11 && rawDigits.startsWith('0')) {
      cleanMobile = rawDigits.slice(1);
    }

    if (cleanMobile.length !== 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (password.length < 4) {
      setError('Password must be at least 4 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match. Please verify your password entry.');
      return;
    }

    setLoading(true);
    try {
      const res = await onWorkerRegister({
        fullName: fullName.trim(),
        email: email.toLowerCase().trim(),
        mobile: cleanMobile,
        password,
        skillCategory,
        stationCode: selectedStation.code,
        stationName: selectedStation.name,
        city: selectedStation.city,
        experienceYears: Number(experienceYears) || 1,
      });

      if (!res.success) {
        setError(res.message);
      }
    } catch (err: any) {
      setError(err?.message || 'Worker registration failed. Please check connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Top Breadcrumb & Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
        <button
          onClick={onBack || (() => onNavigate('landing'))}
          className="inline-flex items-center gap-2 text-xs font-bold text-zinc-200 hover:text-white transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-blue-400" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold">
          <span className="text-zinc-400">Already registered?</span>
          <button
            onClick={() => onNavigate('worker-login')}
            className="text-blue-400 underline hover:text-blue-300 font-bold cursor-pointer"
          >
            Worker Sign In
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        
        {/* Left Column: Form */}
        <div className="lg:col-span-7 bg-[#111114] rounded-3xl border border-zinc-800 p-6 sm:p-8">
          <div className="flex items-center gap-2 mb-2">
            <span className="text-[10px] font-black tracking-wider uppercase text-blue-400">
              VYOM RATH WORKFORCE
            </span>
            <span className="text-xs text-zinc-400 font-medium">· Station Service Registration</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Register as Railway Gig Worker
          </h1>
          <p className="text-xs text-zinc-400 mt-1 mb-6">
            Join the verified on-demand workforce providing essential assistance to passengers at railway stations.
          </p>

          {/* Verification Box */}
          <div className="bg-[#18181D] border border-blue-800/50 rounded-2xl p-4 mb-6 flex items-start gap-3 text-xs text-zinc-200">
            <Shield className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-white">Immediate Station Dispatch &amp; Visibility</p>
              <p className="text-zinc-400 mt-0.5 text-[11px] leading-relaxed">
                Registered railway workers connect directly to the central station dispatch. Once registered, your profile is immediately visible to passengers across all devices.
              </p>
            </div>
          </div>

          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-950/50 border border-red-700/60 text-red-300 text-xs space-y-2">
              <div className="flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 text-red-500 mt-0.5" />
                <span className="font-semibold text-red-300">{error}</span>
              </div>
              {error.toLowerCase().includes('already exists') && (
                <div className="pt-2 border-t border-red-800/40 flex items-center justify-between gap-3">
                  <span className="text-[11px] text-zinc-400">Already registered?</span>
                  <button
                    type="button"
                    onClick={() => onNavigate('worker-login')}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-lg text-xs transition cursor-pointer"
                  >
                    <LogIn className="w-3.5 h-3.5" />
                    <span>Sign In Now</span>
                  </button>
                </div>
              )}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            
            {/* Full Name */}
            <div>
              <label htmlFor="wrk-reg-name" className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                Full Legal Name <span className="text-red-500">*</span>
              </label>
              <input
                id="wrk-reg-name"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="e.g. Ramesh Kumar Verma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-500"
              />
            </div>

            {/* Email and Mobile */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="wrk-reg-email" className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <input
                  id="wrk-reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="e.g. ramesh@vyomrath.worker"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-500"
                />
              </div>

              <div>
                <label htmlFor="wrk-reg-mobile" className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <input
                  id="wrk-reg-mobile"
                  type="tel"
                  required
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-500"
                />
              </div>
            </div>

            {/* Service Skill Category */}
            <div>
              <label htmlFor="wrk-reg-skill" className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                Primary Railway Skill Category <span className="text-red-500">*</span>
              </label>
              <select
                id="wrk-reg-skill"
                value={skillCategory}
                onChange={(e) => setSkillCategory(e.target.value as WorkerSkillCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-500"
              >
                {WORKER_SKILL_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Station and Experience */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="wrk-reg-station" className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Assigned Station Hub <span className="text-red-500">*</span>
                </label>
                <select
                  id="wrk-reg-station"
                  value={stationCode}
                  onChange={(e) => setStationCode(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-500"
                >
                  {RAILWAY_STATIONS.map((stn) => (
                    <option key={stn.code} value={stn.code}>
                      {stn.name} ({stn.code}) - {stn.city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="wrk-reg-exp" className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Experience (Years)
                </label>
                <input
                  id="wrk-reg-exp"
                  type="number"
                  min="0"
                  max="40"
                  value={experienceYears}
                  onChange={(e) => setExperienceYears(parseInt(e.target.value, 10) || 0)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-500"
                />
              </div>
            </div>

            {/* Passwords */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="wrk-reg-pass" className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Password <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="wrk-reg-pass"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Min 4 characters"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-500 pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-2.5 text-zinc-400 hover:text-white cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="wrk-reg-confirm" className="block text-xs font-bold text-zinc-300 uppercase tracking-wider mb-1.5">
                  Confirm Password <span className="text-red-500">*</span>
                </label>
                <input
                  id="wrk-reg-confirm"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-type password"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600 focus:border-red-500"
                />
              </div>
            </div>

            {/* Submit Button */}
            <div className="pt-4">
              <button
                type="submit"
                disabled={loading}
                className={`w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer ${
                  loading ? 'opacity-70 cursor-not-allowed' : ''
                }`}
              >
                <Briefcase className="w-4 h-4" />
                <span>{loading ? 'Creating Worker Profile...' : 'Complete Worker Registration'}</span>
              </button>
            </div>

          </form>

        </div>

        {/* Right Column: Information card */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-[#111114] rounded-3xl border border-zinc-800 p-6 overflow-hidden">
            <div className="flex items-center gap-2.5 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600/20 to-red-600/20 border border-blue-500/45 text-blue-400 flex items-center justify-center">
                <Train className="w-5 h-5" />
              </div>
              <div>
                <span className="font-black text-lg text-white tracking-tight"><span className="text-blue-400">VYOM</span> <span className="text-red-500">RATH</span></span>
                <p className="text-[10px] text-zinc-400 font-medium">Gig Workforce Network</p>
              </div>
            </div>

            <div className="rounded-2xl overflow-hidden mb-4 border border-zinc-800">
              <img
                src={trainJourneyImg}
                onError={(e) => {
                  const target = e.currentTarget;
                  if (target.src !== '/images/rail_care_train_journey.jpg') {
                    target.src = '/images/rail_care_train_journey.jpg';
                  }
                }}
                alt="Train station platform"
                referrerPolicy="no-referrer"
                className="w-full h-40 object-cover brightness-90"
              />
            </div>

            <div className="space-y-3 text-xs text-zinc-300">
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <span>Instant dispatch assignment upon passenger coach request.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-blue-400 shrink-0 mt-0.5" />
                <span>Live mutual radar helps you reach the passenger's exact berth.</span>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>Direct passenger feedback and verified service rating.</span>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-zinc-800 text-center">
              <button
                type="button"
                onClick={() => onNavigate('worker-login')}
                className="text-xs font-bold text-blue-400 hover:text-blue-300 hover:underline cursor-pointer"
              >
                Already have an account? Sign In &rarr;
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
