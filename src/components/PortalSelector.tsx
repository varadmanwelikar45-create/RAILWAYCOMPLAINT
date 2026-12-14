import React, { useState } from 'react';
import { ViewMode, User, Worker } from '../types';
import { Users, Briefcase, ArrowRight, ArrowLeft, UserPlus, Train, ShieldCheck } from 'lucide-react';

interface PortalSelectorProps {
  currentView: ViewMode;
  currentUser: User | null;
  currentWorker: Worker | null;
  onNavigate: (view: ViewMode) => void;
  onClose?: () => void;
  onBack?: () => void;
}

export const PortalSelector: React.FC<PortalSelectorProps> = ({
  currentUser,
  currentWorker,
  onNavigate,
  onClose,
  onBack,
}) => {
  const [showRegisterChoice, setShowRegisterChoice] = useState(false);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-12">
      {/* Top Bar with Back Button */}
      <div className="flex items-center justify-between mb-8">
        {onBack ? (
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-bold text-zinc-200 hover:text-white bg-[#111114] px-3.5 py-2 rounded-xl border border-zinc-800 hover:border-blue-500/60 transition cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4 text-blue-400" />
            <span>Back</span>
          </button>
        ) : <div />}

        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-400">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
          <span>VYOM RATH SECURE ACCESS</span>
        </div>
      </div>

      {/* Main Authentication Container */}
      <div className="bg-[#111114] rounded-3xl border border-zinc-800 p-6 sm:p-10 space-y-8">
        
        {/* Header */}
        <div className="text-center max-w-xl mx-auto space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-600/20 to-red-600/20 border border-blue-500/45 text-blue-400 mb-2">
            <Train className="w-6 h-6" />
          </div>
          <h1 className="text-3xl sm:text-4xl font-black text-white tracking-tight">
            <span className="text-blue-400">VYOM</span> <span className="text-red-500">RATH</span>
          </h1>
          <p className="text-xs sm:text-sm text-zinc-400 font-medium">
            Please choose an action below to proceed.
          </p>
        </div>

        {/* The 3 Primary Actions */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-3xl mx-auto">
          
          {/* Action 1: Login as Passenger */}
          <div className="rounded-2xl border border-zinc-800 hover:border-red-600/70 bg-[#18181D] p-6 flex flex-col justify-between transition-all group">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-red-950/60 text-red-400 flex items-center justify-center border border-red-800/50 group-hover:scale-105 transition-transform">
                <Users className="w-6 h-6 text-red-400" />
              </div>
              <div>
                <h2 className="text-lg font-black text-white group-hover:text-red-400 transition-colors">
                  Passenger Portal
                </h2>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                  Access your coach bookings, request station sahayaks, and track technician arrival.
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-zinc-800">
              <button
                onClick={() => {
                  if (currentUser && !currentUser.isAdmin) {
                    onNavigate('user-dashboard');
                  } else {
                    onNavigate('login');
                  }
                  onClose?.();
                }}
                className="w-full py-2.5 px-4 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{currentUser ? 'Open Dashboard' : 'Passenger Login'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Action 2: Login as Worker */}
          <div className="rounded-2xl border border-zinc-800 hover:border-blue-500/70 bg-[#18181D] p-6 flex flex-col justify-between transition-all group">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-blue-950/60 text-blue-400 flex items-center justify-center border border-blue-700/50 group-hover:scale-105 transition-transform">
                <Briefcase className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h2 className="text-lg font-black text-white group-hover:text-blue-400 transition-colors">
                  Worker Portal
                </h2>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                  For registered railway electricians, plumbers, cleaners, and station attendants.
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-zinc-800">
              <button
                onClick={() => {
                  if (currentWorker) {
                    onNavigate('worker-dashboard');
                  } else {
                    onNavigate('worker-login');
                  }
                  onClose?.();
                }}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{currentWorker ? 'Open Duty Hub' : 'Worker Login'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Action 3: Register */}
          <div className="rounded-2xl border border-zinc-800 hover:border-blue-500/70 bg-[#18181D] p-6 flex flex-col justify-between transition-all group">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-xl bg-blue-950/60 text-blue-400 flex items-center justify-center border border-blue-700/50 group-hover:scale-105 transition-transform">
                <UserPlus className="w-6 h-6 text-blue-400" />
              </div>
              <div>
                <h2 className="text-lg font-black text-white group-hover:text-blue-400 transition-colors">
                  Create Account
                </h2>
                <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
                  Register as a new passenger or apply as a railway gig service provider.
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-zinc-800">
              {!showRegisterChoice ? (
                <button
                  onClick={() => setShowRegisterChoice(true)}
                  className="w-full py-2.5 px-4 bg-[#111114] hover:bg-blue-600 text-white border border-zinc-700 hover:border-blue-600 text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Register</span>
                  <ArrowRight className="w-4 h-4 text-blue-400" />
                </button>
              ) : (
                <div className="space-y-2 animate-fadeIn">
                  <button
                    onClick={() => {
                      onNavigate('register');
                      onClose?.();
                    }}
                    className="w-full py-2 px-3 bg-[#111114] hover:bg-red-950/40 text-zinc-100 border border-zinc-700 hover:border-red-700 text-xs font-bold rounded-lg transition text-left flex items-center justify-between cursor-pointer"
                  >
                    <span>As Passenger</span>
                    <ArrowRight className="w-3.5 h-3.5 text-red-400" />
                  </button>
                  <button
                    onClick={() => {
                      onNavigate('worker-register');
                      onClose?.();
                    }}
                    className="w-full py-2 px-3 bg-[#111114] hover:bg-blue-950/40 text-zinc-100 border border-zinc-700 hover:border-blue-600 text-xs font-bold rounded-lg transition text-left flex items-center justify-between cursor-pointer"
                  >
                    <span>As Worker</span>
                    <ArrowRight className="w-3.5 h-3.5 text-blue-400" />
                  </button>
                </div>
              )}
            </div>
          </div>

        </div>

        {/* Officer Control Center Access Block */}
        <div className="bg-[#18181D] border border-blue-900/40 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-950/60 border border-blue-700/50 text-blue-400 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5 text-blue-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-black text-white uppercase tracking-wider">
                  Government Railway Officer Portal
                </h3>
                <span className="text-blue-400 font-extrabold text-[10px] uppercase">
                  · SDRO / Admin
                </span>
              </div>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                Senior Divisional Railway Officers: review gig worker registrations, verify credentials, and dispatch specialists to passenger grievances.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              if (currentUser?.isAdmin) {
                onNavigate('admin-dashboard');
              } else {
                onNavigate('admin-login');
              }
              onClose?.();
            }}
            className="w-full sm:w-auto px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-black text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <span>{currentUser?.isAdmin ? 'Open Control Center' : 'Officer Login'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

      </div>
    </div>
  );
};
