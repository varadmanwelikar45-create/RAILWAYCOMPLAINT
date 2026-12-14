import React, { useState } from 'react';
import { ViewMode } from '../types';
import { Shield, AlertCircle, ArrowLeft, Key, Lock } from 'lucide-react';

interface AdminLoginPageProps {
  onAdminLogin: (
    email: string,
    password: string
  ) => Promise<{ success: boolean; message: string }> | { success: boolean; message: string };
  onNavigate: (view: ViewMode) => void;
  onBack?: () => void;
}

export const AdminLoginPage: React.FC<AdminLoginPageProps> = ({ onAdminLogin, onNavigate, onBack }) => {
  const [email, setEmail] = useState('admin@railcare.gov.in');
  const [password, setPassword] = useState('Admin@1234');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const res = await Promise.resolve(onAdminLogin(email.trim().toLowerCase(), password));
      if (res && res.success) {
        onNavigate('admin-dashboard');
      } else {
        setError(res?.message || 'Invalid administrator credentials.');
      }
    } catch (err: any) {
      setError(err?.message || 'Admin authentication failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-8 sm:py-12 px-4 sm:px-6">
      <div className="mb-4">
        <button
          onClick={onBack || (() => onNavigate('portal-selection'))}
          className="inline-flex items-center gap-2 text-xs font-bold text-zinc-200 hover:text-white bg-[#111114] px-3.5 py-2 rounded-xl border border-zinc-800 hover:border-blue-500/60 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-blue-400" />
          <span>Back</span>
        </button>
      </div>
      <div className="bg-[#111114] rounded-3xl border border-zinc-800 p-8 sm:p-10 relative">
        
        {/* Official Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-blue-400 mb-3">
            <Lock className="w-3 h-3 text-blue-400" />
            AUTHORIZED PERSONNEL ONLY
          </div>

          <div className="w-14 h-14 bg-gradient-to-br from-blue-600/20 to-red-600/20 text-red-500 border border-blue-500/40 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <Shield className="w-7 h-7 text-red-500" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
            <span className="text-blue-400">RAIL CARE</span> Control Center
          </h1>
          <p className="text-xs text-zinc-400 mt-1 font-medium">
            Station Administration &amp; Grievance Management
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-red-950/50 border border-red-700/60 text-xs text-red-300 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-500" />
            <div className="font-medium">{error}</div>
          </div>
        )}

        {/* Credentials reminder box with 1-click autofill */}
        <div className="mb-6 p-4 bg-[#18181D] border border-blue-900/40 rounded-2xl text-xs text-zinc-200 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-extrabold text-white flex items-center gap-1.5">
              <Key className="w-4 h-4 text-blue-400" /> Default Officer Credentials:
            </span>
            <button
              type="button"
              onClick={() => {
                setEmail('admin@railcare.gov.in');
                setPassword('Admin@1234');
              }}
              className="text-[10px] font-extrabold px-2.5 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition cursor-pointer"
            >
              1-Click Auto-Fill
            </button>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[11px] text-zinc-400">
            <span>Email: <code className="font-mono text-blue-300 font-bold bg-[#111114] px-2 py-0.5 rounded border border-zinc-800">admin@railcare.gov.in</code></span>
            <span>Password: <code className="font-mono text-blue-300 font-bold bg-[#111114] px-2 py-0.5 rounded border border-zinc-800">Admin@1234</code></span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-login-email" className="block text-xs font-bold text-zinc-300 mb-1.5">
              Official Email <span className="text-red-500">*</span>
            </label>
            <input
              id="admin-login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-500 transition text-zinc-100"
              required
            />
          </div>

          <div>
            <label htmlFor="admin-login-password" className="block text-xs font-bold text-zinc-300 mb-1.5">
              Master Password <span className="text-red-500">*</span>
            </label>
            <input
              id="admin-login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-[#18181D] border border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 focus:border-blue-500 transition text-zinc-100"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 px-4 bg-red-600 hover:bg-red-700 text-white text-sm font-black rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer mt-4 ${
              loading ? 'opacity-70 cursor-not-allowed' : ''
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>{loading ? 'Authenticating...' : 'Authenticate Officer Access'}</span>
          </button>
        </form>

        <div className="mt-8 text-center text-xs text-zinc-400 border-t border-zinc-800 pt-4">
          <button
            onClick={() => onNavigate('login')}
            className="text-blue-400 hover:text-blue-300 hover:underline inline-flex items-center gap-1.5 font-bold cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to passenger login
          </button>
        </div>

      </div>
    </div>
  );
};
