import React from 'react';
import { ViewMode, User, WorkerServiceRequest, Worker } from '../types';
import { 
  ArrowRight,
  Users, 
  Briefcase,
  Train, 
  ShieldCheck,
  Sparkles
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
  onNavigate,
}) => {
  return (
    <div className="py-8 sm:py-10 max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
      
      {/* Hero Header */}
      <div className="text-center max-w-2xl mx-auto space-y-2.5">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-blue-400">
          <Train className="w-3.5 h-3.5 text-red-500" />
          <span>VYOMRATH · RAILWAY COMPLAINT REDRESSAL</span>
        </div>
        
        <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
          Select Your Portal
        </h1>
        
        <p className="text-xs sm:text-sm text-zinc-400">
          Connect passengers, authorized gig technicians, and railway divisional officers for swift complaint resolution.
        </p>
      </div>

      {/* 3 Streamlined Portals */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        
        {/* Portal 1: Passenger */}
        <div className="bg-[#111114] rounded-2xl border border-zinc-800 p-6 flex flex-col justify-between hover:border-red-600/70 transition-all group">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-xl bg-red-600/15 border border-red-600/35 text-red-500 flex items-center justify-center group-hover:bg-red-600 group-hover:text-white transition-colors">
              <Users className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-red-400">
                Passenger
              </span>
              <h2 className="text-lg font-black text-white mt-1">
                Passenger Portal
              </h2>
              <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                File AI voice/photo grievances, track assigned technician arrival at your berth, and verify resolution proofs.
              </p>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-800/80 space-y-2">
            <button
              onClick={() => onNavigate(currentUser ? 'user-dashboard' : 'login')}
              className="w-full py-2.5 px-3 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{currentUser ? 'Open Dashboard' : 'Passenger Sign In'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigate('register')}
              className="w-full py-2 px-3 text-zinc-400 hover:text-white text-xs font-semibold rounded-lg text-center cursor-pointer transition-colors"
            >
              New Passenger? Register
            </button>
          </div>
        </div>

        {/* Portal 2: Gig Worker */}
        <div className="bg-[#111114] rounded-2xl border border-zinc-800 p-6 flex flex-col justify-between hover:border-blue-500/70 transition-all group">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-xl bg-blue-600/15 border border-blue-500/40 text-blue-400 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-colors">
              <Briefcase className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400">
                Gig Worker
              </span>
              <h2 className="text-lg font-black text-white mt-1">
                Gig Worker Panel
              </h2>
              <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                Accept assigned coach tasks during scheduled halts, navigate to passenger berths, and upload Before/After photo proof.
              </p>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-800/80 space-y-2">
            <button
              onClick={() => onNavigate('worker-login')}
              className="w-full py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Worker Sign In</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigate('worker-register')}
              className="w-full py-2 px-3 text-zinc-400 hover:text-blue-300 text-xs font-semibold rounded-lg text-center cursor-pointer transition-colors"
            >
              New Gig Worker? Register
            </button>
          </div>
        </div>

        {/* Portal 3: Govt Officer */}
        <div className="bg-[#111114] rounded-2xl border border-zinc-800 p-6 flex flex-col justify-between hover:border-red-600/70 transition-all group">
          <div className="space-y-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600/15 to-red-600/20 border border-red-600/40 text-red-400 flex items-center justify-center group-hover:bg-red-600 group-hover:text-white transition-colors">
              <ShieldCheck className="w-6 h-6" />
            </div>

            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-blue-400">
                Official
              </span>
              <h2 className="text-lg font-black text-white mt-1">
                Officer Control Center
              </h2>
              <p className="text-xs text-zinc-400 mt-1.5 leading-relaxed">
                Verify worker credentials, dispatch technicians to coach grievances, and monitor CAG 2-hour SLA compliance.
              </p>
            </div>
          </div>

          <div className="mt-6 pt-4 border-t border-zinc-800/80 space-y-2">
            <button
              onClick={() => onNavigate(currentUser?.isAdmin ? 'admin-dashboard' : 'admin-login')}
              className="w-full py-2.5 px-3 bg-[#18181D] hover:bg-red-600 text-white border border-zinc-700 hover:border-red-600 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>{currentUser?.isAdmin ? 'Open Officer Dashboard' : 'Officer Sign In'}</span>
              <ArrowRight className="w-3.5 h-3.5 text-red-400 group-hover:text-white" />
            </button>
            <div className="py-2 text-[11px] text-zinc-500 text-center">
              Divisional Administration
            </div>
          </div>
        </div>

      </div>

      {/* Quick Action Strip: AI Grievance */}
      <div className="bg-[#111114] rounded-2xl border border-blue-800/40 p-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-blue-950/70 border border-blue-700/50 text-blue-400 flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <strong className="text-white block">Have an onboard railway issue right now?</strong>
            <span className="text-zinc-400">Upload an image or voice description; AI categorizes and alerts station personnel.</span>
          </div>
        </div>
        <button
          onClick={() => onNavigate(currentUser ? 'register-complaint' : 'login')}
          className="px-4 py-2.5 bg-gradient-to-r from-red-600 to-blue-600 hover:from-red-700 hover:to-blue-700 text-white font-bold rounded-xl shrink-0 cursor-pointer transition"
        >
          Report Issue &rarr;
        </button>
      </div>

    </div>
  );
};
