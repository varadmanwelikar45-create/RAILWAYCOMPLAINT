import React, { useState } from 'react';
import { User, Worker, ViewMode } from '../types';
import { LogOut, Train, Briefcase, Menu, X, ArrowLeft, User as UserIcon } from 'lucide-react';

interface NavbarProps {
  currentUser: User | null;
  currentWorker?: Worker | null;
  currentView: ViewMode;
  onNavigate: (view: ViewMode) => void;
  onLogout: () => void;
  onWorkerLogout?: () => void;
  onOpenEmergency?: () => void;
  onBack?: () => void;
  canGoBack?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  currentUser,
  currentWorker,
  currentView,
  onNavigate,
  onLogout,
  onWorkerLogout,
  onBack,
  canGoBack = false,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <header className="bg-white/95 border-b border-slate-200 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-6">
          {/* Zone 1: Back Button & Brand Wordmark */}
          <div className="flex items-center gap-3">
            {canGoBack && onBack && (
              <button
                onClick={onBack}
                className="p-1.5 -ml-1 rounded-xl text-slate-700 hover:text-blue-700 hover:bg-blue-50 transition cursor-pointer flex items-center gap-1.5 text-xs font-bold shrink-0 border border-slate-200 hover:border-blue-300"
                title="Go Back"
              >
                <ArrowLeft className="w-4 h-4 text-blue-600" />
                <span className="hidden sm:inline">Back</span>
              </button>
            )}

            <button
              onClick={() => {
                onNavigate('landing');
                setMobileMenuOpen(false);
              }}
              className="flex items-center gap-2.5 text-left group cursor-pointer focus:outline-none shrink-0"
            >
              <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-xs group-hover:bg-blue-700 transition-colors">
                <Train className="w-4 h-4" />
              </div>
              <span className="font-black text-xl tracking-tight whitespace-nowrap">
                <span className="text-blue-700">VYOM</span>
                <span className="text-orange-600">RATH</span>
              </span>
            </button>
          </div>

          {/* Zone 2: Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-bold text-slate-600">
            <button
              onClick={() => onNavigate('landing')}
              className={`transition-colors whitespace-nowrap cursor-pointer pb-1 ${
                currentView === 'landing'
                  ? 'text-blue-700 border-b-2 border-blue-600'
                  : 'text-slate-600 hover:text-blue-700'
              }`}
            >
              Home
            </button>

            {currentUser?.isAdmin ? (
              <button
                onClick={() => onNavigate('admin-dashboard')}
                className={`transition-colors whitespace-nowrap cursor-pointer pb-1 ${
                  currentView === 'admin-dashboard'
                    ? 'text-blue-700 border-b-2 border-orange-600 font-black'
                    : 'text-slate-600 hover:text-blue-700'
                }`}
              >
                Officer Control Center
              </button>
            ) : currentUser ? (
              <button
                onClick={() => onNavigate('user-dashboard')}
                className={`transition-colors whitespace-nowrap cursor-pointer pb-1 ${
                  currentView === 'user-dashboard'
                    ? 'text-orange-600 border-b-2 border-orange-600'
                    : 'text-slate-600 hover:text-orange-600'
                }`}
              >
                Passenger Dashboard
              </button>
            ) : null}

            <button
              onClick={() => onNavigate('portal-selection')}
              className={`transition-colors whitespace-nowrap cursor-pointer pb-1 ${
                currentView === 'portal-selection'
                  ? 'text-blue-700 border-b-2 border-blue-600'
                  : 'text-slate-600 hover:text-blue-700'
              }`}
            >
              Portals
            </button>

            {currentWorker && (
              <button
                onClick={() => onNavigate('worker-dashboard')}
                className={`transition-colors whitespace-nowrap cursor-pointer pb-1 ${
                  currentView === 'worker-dashboard'
                    ? 'text-teal-700 border-b-2 border-teal-600'
                    : 'text-slate-600 hover:text-teal-700'
                }`}
              >
                Worker Duty
              </button>
            )}
          </nav>

          {/* Zone 3: Active Sessions */}
          <div className="flex items-center gap-3 shrink-0">
            {currentWorker && (
              <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-xl px-2.5 py-1.5">
                <button
                  onClick={() => onNavigate('worker-dashboard')}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg transition cursor-pointer whitespace-nowrap ${
                    currentView === 'worker-dashboard'
                      ? 'bg-blue-600 text-white font-extrabold'
                      : 'text-blue-900 hover:bg-blue-100'
                  }`}
                >
                  <Briefcase className="w-3.5 h-3.5" />
                  <span>{currentWorker.fullName.split(' ')[0]}</span>
                </button>
                <div className="text-right border-l border-blue-200 pl-2 hidden md:block">
                  <div className="text-[10px] text-blue-700 font-semibold font-mono">
                    {currentWorker.stationCode}
                  </div>
                </div>
                {onWorkerLogout && (
                  <button
                    onClick={onWorkerLogout}
                    className="p-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                    title="Worker Sign Out"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {currentUser && (
              <div className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 border bg-slate-50 border-slate-200">
                <button
                  onClick={() => onNavigate(currentUser.isAdmin ? 'admin-dashboard' : 'user-dashboard')}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg transition cursor-pointer whitespace-nowrap ${
                    (currentUser.isAdmin && currentView === 'admin-dashboard') || (!currentUser.isAdmin && currentView === 'user-dashboard')
                      ? 'bg-orange-600 text-white font-black'
                      : 'text-slate-800 hover:bg-slate-200/70'
                  }`}
                >
                  <UserIcon className="w-3.5 h-3.5" />
                  <span className="font-bold max-w-[120px] truncate">
                    {currentUser.isAdmin ? 'Officer ' + currentUser.fullName.split(' ')[0] : currentUser.fullName}
                  </span>
                </button>

                <button
                  onClick={onLogout}
                  className="p-1 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-slate-700 hover:bg-slate-100 border border-slate-200 rounded-xl transition cursor-pointer"
              title="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-slate-200 bg-white space-y-1.5 text-xs font-bold text-slate-700">
            {canGoBack && onBack && (
              <button
                onClick={() => {
                  onBack();
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left py-2 px-3 rounded-lg hover:bg-blue-50 flex items-center gap-2 text-slate-700"
              >
                <ArrowLeft className="w-4 h-4 text-blue-600" />
                <span>Go Back</span>
              </button>
            )}
            <button
              onClick={() => {
                onNavigate('landing');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left py-2.5 px-3 rounded-lg hover:bg-slate-100 text-slate-900 font-black"
            >
              Home
            </button>
            {currentUser?.isAdmin && (
              <button
                onClick={() => {
                  onNavigate('admin-dashboard');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left py-2.5 px-3 rounded-lg hover:bg-orange-50 text-orange-700 font-bold"
              >
                Officer Control Center
              </button>
            )}
            {currentUser && !currentUser.isAdmin && (
              <button
                onClick={() => {
                  onNavigate('user-dashboard');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left py-2.5 px-3 rounded-lg hover:bg-slate-100 text-slate-800"
              >
                Passenger Dashboard
              </button>
            )}
            <button
              onClick={() => {
                onNavigate('portal-selection');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left py-2.5 px-3 rounded-lg hover:bg-blue-50 text-blue-700"
            >
              Portals
            </button>
            {currentWorker && (
              <button
                onClick={() => {
                  onNavigate('worker-dashboard');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left py-2.5 px-3 rounded-lg hover:bg-teal-50 text-teal-700"
              >
                Worker Duty
              </button>
            )}
          </div>
        )}
      </div>
    </header>
  );
};
