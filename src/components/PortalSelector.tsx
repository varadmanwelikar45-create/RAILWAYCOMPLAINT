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
    <div className="max-w-4xl mx-auto px-4 py-6 sm:py-10">
      <div className="flex items-center justify-between mb-6">
        {onBack ? (
          <button
            onClick={onBack}
            className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-blue-700 bg-white px-3.5 py-2 rounded-xl border border-slate-200 hover:border-blue-300 transition cursor-pointer shadow-xs"
          >
            <ArrowLeft className="w-4 h-4 text-blue-600" />
            <span>Back</span>
          </button>
        ) : <div />}

        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-blue-700 bg-white/90 px-3 py-1.5 rounded-xl border border-blue-200">
          <ShieldCheck className="w-3.5 h-3.5 text-blue-600" />
          <span>VYOM RATH ACCESS</span>
        </div>
      </div>

      <div className="bg-white/95 rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-8">
        <div className="text-center max-w-xl mx-auto space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-600 text-white mb-1 shadow-xs">
            <Train className="w-6 h-6" />
          </div>
          <h1 className="text-3xl font-black tracking-tight">
            <span className="text-blue-700">VYOM</span> <span className="text-orange-600">RATH</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 font-medium">
            Select a portal to sign in or create an account.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 max-w-3xl mx-auto">
          {/* Passenger Portal */}
          <div className="rounded-2xl border border-slate-200 hover:border-orange-400 bg-slate-50 p-6 flex flex-col justify-between transition-all group">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center border border-orange-200">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900">Passenger Portal</h2>
                <p className="text-xs text-slate-600 mt-1">
                  File grievances and track station specialist arrival live.
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200">
              <button
                onClick={() => {
                  onNavigate(currentUser && !currentUser.isAdmin ? 'user-dashboard' : 'login');
                  onClose?.();
                }}
                className="w-full py-2.5 px-4 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{currentUser ? 'Open Dashboard' : 'Passenger Login'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Worker Portal */}
          <div className="rounded-2xl border border-slate-200 hover:border-blue-400 bg-slate-50 p-6 flex flex-col justify-between transition-all group">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center border border-blue-200">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900">Worker Portal</h2>
                <p className="text-xs text-slate-600 mt-1">
                  View live passenger complaints and officer work dispatches.
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200">
              <button
                onClick={() => {
                  onNavigate(currentWorker ? 'worker-dashboard' : 'worker-login');
                  onClose?.();
                }}
                className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>{currentWorker ? 'Open Duty Hub' : 'Worker Login'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Register */}
          <div className="rounded-2xl border border-slate-200 hover:border-teal-400 bg-slate-50 p-6 flex flex-col justify-between transition-all group">
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center border border-teal-200">
                <UserPlus className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-lg font-black text-slate-900">Create Account</h2>
                <p className="text-xs text-slate-600 mt-1">
                  Register as a passenger or railway gig technician.
                </p>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-slate-200">
              {!showRegisterChoice ? (
                <button
                  onClick={() => setShowRegisterChoice(true)}
                  className="w-full py-2.5 px-4 bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span>Register</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <div className="space-y-2">
                  <button
                    onClick={() => {
                      onNavigate('register');
                      onClose?.();
                    }}
                    className="w-full py-2 px-3 bg-white hover:bg-orange-50 text-slate-900 border border-slate-200 hover:border-orange-300 text-xs font-bold rounded-lg transition text-left flex items-center justify-between cursor-pointer"
                  >
                    <span>As Passenger</span>
                    <ArrowRight className="w-3.5 h-3.5 text-orange-600" />
                  </button>
                  <button
                    onClick={() => {
                      onNavigate('worker-register');
                      onClose?.();
                    }}
                    className="w-full py-2 px-3 bg-white hover:bg-blue-50 text-slate-900 border border-slate-200 hover:border-blue-300 text-xs font-bold rounded-lg transition text-left flex items-center justify-between cursor-pointer"
                  >
                    <span>As Gig Worker</span>
                    <ArrowRight className="w-3.5 h-3.5 text-blue-600" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Officer Control Center Access Block */}
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-700 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
                Government Officer Control Center
              </h3>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Inspect worker verification photos, approve applicants, and assign technicians to complaints.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              onNavigate(currentUser?.isAdmin ? 'admin-dashboard' : 'admin-login');
              onClose?.();
            }}
            className="w-full sm:w-auto px-4 py-2.5 bg-slate-900 hover:bg-indigo-700 text-white font-bold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <span>{currentUser?.isAdmin ? 'Open Control Center' : 'Officer Login'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
