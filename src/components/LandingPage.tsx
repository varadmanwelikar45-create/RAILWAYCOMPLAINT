import React from 'react';
import { ViewMode, User, WorkerServiceRequest, Worker } from '../types';
import { SERVICE_VISUALS } from '../data/serviceVisuals';
import {
  ArrowRight,
  Users,
  Briefcase,
  Train,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';

interface LandingPageProps {
  currentUser: User | null;
  complaints?: any[];
  workerRequests?: WorkerServiceRequest[];
  workers?: Worker[];
  onNavigate: (view: ViewMode) => void;
}

export const LandingPage: React.FC<LandingPageProps> = ({
  currentUser,
  workers = [],
  onNavigate,
}) => {
  const verifiedWorkersCount = workers.filter((w) => w.verificationStatus === 'Verified').length;

  return (
    <div className="py-7 sm:py-9 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      {/* Compact Bright Hero Card */}
      <div className="bg-white/92 rounded-3xl border border-blue-200/80 shadow-sm p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-blue-700">
            <Train className="w-4 h-4 text-orange-600" />
            <span>VYOMRATH · INDIAN RAILWAYS ASSISTANCE</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-black text-slate-900 tracking-tight leading-tight">
            Fast Coach Help &amp; Live Dispatch
          </h1>

          <p className="text-xs sm:text-sm text-slate-600 font-medium">
            Report any coach issue or book verified railway technicians directly to your berth.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            onClick={() => onNavigate(currentUser ? 'register-complaint' : 'login')}
            className="px-5 py-3 bg-gradient-to-r from-orange-600 to-rose-600 hover:from-orange-700 hover:to-rose-700 text-white font-black text-xs rounded-xl shadow-xs cursor-pointer transition flex items-center gap-2"
          >
            <Sparkles className="w-4 h-4" />
            <span>Report Issue Now</span>
          </button>
          <button
            onClick={() => onNavigate('portal-selection')}
            className="px-5 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer transition flex items-center gap-2"
          >
            <span>All Portals</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 3 Portals Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Passenger Portal */}
        <div className="bg-white/95 rounded-2xl border border-slate-200 hover:border-orange-400 shadow-xs p-6 flex flex-col justify-between transition-all group">
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-orange-50 border border-orange-200 text-orange-600 flex items-center justify-center group-hover:bg-orange-600 group-hover:text-white transition-colors">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">Passenger Portal</h2>
              <p className="text-xs text-slate-600 mt-1">
                Submit voice/photo grievances and track live technician arrival.
              </p>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
            <button
              onClick={() => onNavigate(currentUser ? 'user-dashboard' : 'login')}
              className="w-full py-2.5 px-3 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{currentUser ? 'Open Dashboard' : 'Passenger Sign In'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigate('register')}
              className="w-full py-1.5 text-slate-600 hover:text-orange-600 text-xs font-semibold text-center cursor-pointer transition-colors"
            >
              New Passenger? Register
            </button>
          </div>
        </div>

        {/* Gig Worker Portal */}
        <div className="bg-white/95 rounded-2xl border border-slate-200 hover:border-blue-400 shadow-xs p-6 flex flex-col justify-between transition-all group">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Briefcase className="w-5 h-5" />
              </div>
              {verifiedWorkersCount > 0 && (
                <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-200 px-2.5 py-1 rounded-lg tabular-nums">
                  {verifiedWorkersCount} Verified
                </span>
              )}
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">Gig Worker Panel</h2>
              <p className="text-xs text-slate-600 mt-1">
                Receive passenger alerts, officer tasks, and live coach directions.
              </p>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
            <button
              onClick={() => onNavigate('worker-login')}
              className="w-full py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Worker Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigate('worker-register')}
              className="w-full py-1.5 text-slate-600 hover:text-blue-700 text-xs font-semibold text-center cursor-pointer transition-colors"
            >
              Register with ID Photo
            </button>
          </div>
        </div>

        {/* Officer Control Center */}
        <div className="bg-white/95 rounded-2xl border border-slate-200 hover:border-indigo-400 shadow-xs p-6 flex flex-col justify-between transition-all group">
          <div className="space-y-3">
            <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 flex items-center justify-center group-hover:bg-indigo-700 group-hover:text-white transition-colors">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-black text-slate-900">Officer Control</h2>
              <p className="text-xs text-slate-600 mt-1">
                Verify worker photos and assign technicians to complaints live.
              </p>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 space-y-2">
            <button
              onClick={() => onNavigate(currentUser?.isAdmin ? 'admin-dashboard' : 'admin-login')}
              className="w-full py-2.5 px-3 bg-slate-900 hover:bg-indigo-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{currentUser?.isAdmin ? 'Open Officer Panel' : 'Officer Sign In'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <div className="py-1.5 text-[11px] text-slate-500 text-center font-medium">
              Divisional Control Room
            </div>
          </div>
        </div>
      </div>

      {/* Real Problem & Service Visual Guide */}
      <div className="bg-white/95 rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-black text-slate-900">
              Service &amp; Problem Guide
            </h2>
            <p className="text-xs text-slate-600">
              Tap any category to report an issue or request a verified specialist at your coach.
            </p>
          </div>
          <button
            onClick={() => onNavigate(currentUser ? 'book-worker' : 'login')}
            className="text-xs font-bold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1 cursor-pointer shrink-0"
          >
            <span>Browse All Specialists</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {SERVICE_VISUALS.map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate(currentUser ? 'register-complaint' : 'login')}
              className="group text-left bg-slate-50 hover:bg-white rounded-2xl border border-slate-200 hover:border-blue-400 overflow-hidden transition-all cursor-pointer shadow-2xs"
            >
              <div className="relative h-36 overflow-hidden bg-slate-200">
                <img
                  src={item.image}
                  alt={item.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <span className={`absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-md text-[10px] font-bold ${item.badgeColor}`}>
                  {item.shortTag}
                </span>
              </div>
              <div className="p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-black text-slate-900 group-hover:text-blue-700 transition-colors">
                    {item.title}
                  </h3>
                  <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 shrink-0" />
                </div>
                <p className="text-[11px] text-slate-600 mt-1 line-clamp-1">
                  {item.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
