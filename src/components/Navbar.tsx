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
    <header className="bg-[#09090B]/95 backdrop-blur-md border-b border-zinc-800/90 sticky top-0 z-40">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-6">
          
          {/* Zone 1: Back Button & VYOM RATH Brand Wordmark */}
          <div className="flex items-center gap-3">
            {canGoBack && onBack && (
              <button
                onClick={onBack}
                className="p-1.5 -ml-1 rounded-xl text-zinc-200 hover:text-white hover:bg-[#18181D] transition cursor-pointer flex items-center gap-1.5 text-xs font-bold shrink-0 border border-zinc-800 hover:border-blue-500/60"
                title="Go Back to Previous Page"
              >
                <ArrowLeft className="w-4 h-4 text-blue-400" />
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
              <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-600/20 to-red-600/20 flex items-center justify-center text-blue-400 border border-blue-500/45 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                <Train className="w-4 h-4" />
              </div>
              <span className="font-black text-xl tracking-tight text-white whitespace-nowrap">
                <span className="text-blue-400">VYOM</span><span className="text-red-500">RATH</span>
              </span>
            </button>
          </div>

          {/* Zone 2: Navigation Links */}
          <nav className="hidden md:flex items-center gap-8 text-xs font-bold text-zinc-300">
            <button
              onClick={() => onNavigate('landing')}
              className={`transition-colors whitespace-nowrap cursor-pointer pb-1 ${
                currentView === 'landing'
                  ? 'text-white border-b-2 border-red-500'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              Home
            </button>

            {currentUser?.isAdmin ? (
              <button
                onClick={() => onNavigate('admin-dashboard')}
                className={`transition-colors whitespace-nowrap cursor-pointer pb-1 ${
                  currentView === 'admin-dashboard'
                    ? 'text-white border-b-2 border-red-500 font-black'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Officer Control Center
              </button>
            ) : currentUser ? (
              <button
                onClick={() => onNavigate('user-dashboard')}
                className={`transition-colors whitespace-nowrap cursor-pointer pb-1 ${
                  currentView === 'user-dashboard'
                    ? 'text-white border-b-2 border-red-500'
                    : 'text-zinc-400 hover:text-white'
                }`}
              >
                Passenger Dashboard
              </button>
            ) : null}

            <button
              onClick={() => onNavigate('portal-selection')}
              className={`transition-colors whitespace-nowrap cursor-pointer pb-1 ${
                currentView === 'portal-selection'
                  ? 'text-white border-b-2 border-blue-500'
                  : 'text-zinc-400 hover:text-blue-300'
              }`}
            >
              Portals
            </button>

            {currentWorker && (
              <button
                onClick={() => onNavigate('worker-dashboard')}
                className={`transition-colors whitespace-nowrap cursor-pointer pb-1 ${
                  currentView === 'worker-dashboard'
                    ? 'text-white border-b-2 border-blue-500'
                    : 'text-zinc-400 hover:text-blue-300'
                }`}
              >
                Worker Station Duty
              </button>
            )}
          </nav>

          {/* Zone 3: Active User/Worker Sessions */}
          <div className="flex items-center gap-3 shrink-0">
            {/* Worker Session Active */}
            {currentWorker && (
              <div className="flex items-center gap-2 bg-[#141418] border border-blue-900/50 rounded-xl px-2.5 py-1.5">
                <button
                  onClick={() => onNavigate('worker-dashboard')}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg transition cursor-pointer whitespace-nowrap ${
                    currentView === 'worker-dashboard'
                      ? 'bg-blue-600 text-white font-extrabold'
                      : 'text-zinc-200 hover:bg-[#1E1E24]'
                  }`}
                >
                  <Briefcase className={`w-3.5 h-3.5 ${currentView === 'worker-dashboard' ? 'text-white' : 'text-blue-400'}`} />
                  <span>{currentWorker.fullName.split(' ')[0]}</span>
                </button>
                <div className="text-right border-l border-zinc-800 pl-2 hidden md:block">
                  <div className="text-[10px] text-blue-300 font-medium font-mono">
                    {currentWorker.stationCode} · On Duty
                  </div>
                </div>
                {onWorkerLogout && (
                  <button
                    onClick={onWorkerLogout}
                    className="p-1 text-zinc-400 hover:text-red-400 hover:bg-red-950/50 rounded-lg transition cursor-pointer"
                    title="Worker Sign Out"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Passenger / Admin Session Active */}
            {currentUser && (
              <div className="flex items-center gap-2 rounded-xl px-2.5 py-1.5 border bg-[#141418] border-zinc-800">
                <button
                  onClick={() => onNavigate(currentUser.isAdmin ? 'admin-dashboard' : 'user-dashboard')}
                  className={`inline-flex items-center gap-1.5 text-xs font-bold px-2.5 py-1 rounded-lg transition cursor-pointer whitespace-nowrap ${
                    (currentUser.isAdmin && currentView === 'admin-dashboard') || (!currentUser.isAdmin && currentView === 'user-dashboard')
                      ? 'bg-red-600 text-white font-black'
                      : 'text-zinc-200 hover:bg-[#1E1E24]'
                  }`}
                >
                  <UserIcon className={`w-3.5 h-3.5 ${
                    (currentUser.isAdmin && currentView === 'admin-dashboard') || (!currentUser.isAdmin && currentView === 'user-dashboard')
                      ? 'text-white'
                      : 'text-red-500'
                  }`} />
                  <span className="font-bold max-w-[120px] truncate">
                    {currentUser.isAdmin ? 'Officer ' + currentUser.fullName.split(' ')[0] : currentUser.fullName}
                  </span>
                </button>

                <button
                  onClick={onLogout}
                  className="p-1 text-zinc-400 hover:text-red-400 hover:bg-red-950/50 rounded-lg transition cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 text-zinc-200 hover:bg-[#18181D] border border-zinc-800 rounded-xl transition cursor-pointer"
              title="Toggle Menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden py-4 border-t border-zinc-800 bg-[#09090B] space-y-1.5 text-xs font-bold text-zinc-200">
            {canGoBack && onBack && (
              <button
                onClick={() => {
                  onBack();
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left py-2 px-3 rounded-lg hover:bg-[#18181D] flex items-center gap-2 text-zinc-200"
              >
                <ArrowLeft className="w-4 h-4 text-blue-400" />
                <span>Go Back</span>
              </button>
            )}
            <button
              onClick={() => {
                onNavigate('landing');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left py-2.5 px-3 rounded-lg hover:bg-[#18181D] text-white font-black"
            >
              Home
            </button>
            {currentUser?.isAdmin && (
              <button
                onClick={() => {
                  onNavigate('admin-dashboard');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left py-2.5 px-3 rounded-lg hover:bg-[#18181D] text-red-400 font-bold flex items-center justify-between"
              >
                <span>Officer Control Center</span>
                <span className="px-1.5 py-0.5 rounded bg-blue-950/70 border border-blue-700/60 text-blue-300 text-[10px]">Admin</span>
              </button>
            )}
            {currentUser && !currentUser.isAdmin && (
              <button
                onClick={() => {
                  onNavigate('user-dashboard');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left py-2.5 px-3 rounded-lg hover:bg-[#18181D] text-zinc-200"
              >
                Passenger Dashboard
              </button>
            )}
            <button
              onClick={() => {
                onNavigate('portal-selection');
                setMobileMenuOpen(false);
              }}
              className="w-full text-left py-2.5 px-3 rounded-lg hover:bg-[#18181D] text-blue-300"
            >
              Portals (Passenger / Worker / Officer)
            </button>
            {currentWorker && (
              <button
                onClick={() => {
                  onNavigate('worker-dashboard');
                  setMobileMenuOpen(false);
                }}
                className="w-full text-left py-2.5 px-3 rounded-lg hover:bg-[#18181D] text-blue-300"
              >
                Worker Station Duty
              </button>
            )}
          </div>
        )}

      </div>
    </header>
  );
};
