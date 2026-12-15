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
      setError(err?.message || 'Admin authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto py-8 sm:py-10 px-4 sm:px-6">
      <div className="mb-4">
        <button
          onClick={onBack || (() => onNavigate('portal-selection'))}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-blue-700 bg-white px-3.5 py-2 rounded-xl border border-slate-200 transition cursor-pointer shadow-xs"
        >
          <ArrowLeft className="w-4 h-4 text-blue-600" />
          <span>Back</span>
        </button>
      </div>

      <div className="bg-white/95 rounded-3xl border border-slate-200 shadow-sm p-8 sm:p-10">
        <div className="text-center mb-7">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-extrabold uppercase tracking-wider text-indigo-700 mb-3">
            <Lock className="w-3 h-3" />
            AUTHORIZED OFFICER ACCESS
          </div>

          <div className="w-14 h-14 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <Shield className="w-7 h-7" />
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            <span className="text-blue-700">VYOM RATH</span> Officer Control
          </h1>
          <p className="text-xs text-slate-600 mt-1 font-medium">
            Worker Verification &amp; Grievance Dispatch Desk
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-rose-600" />
            <div className="font-medium">{error}</div>
          </div>
        )}

        <div className="mb-6 p-4 bg-blue-50 border border-blue-200 rounded-2xl text-xs text-slate-800 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-extrabold flex items-center gap-1.5">
              <Key className="w-4 h-4 text-blue-600" /> Officer Credentials:
            </span>
            <button
              type="button"
              onClick={() => {
                setEmail('admin@railcare.gov.in');
                setPassword('Admin@1234');
              }}
              className="text-[10px] font-extrabold px-2.5 py-1 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition cursor-pointer"
            >
              Auto-Fill
            </button>
          </div>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[11px] text-slate-600">
            <span>Email: <code className="font-mono text-blue-700 font-bold bg-white px-2 py-0.5 rounded border border-blue-200">admin@railcare.gov.in</code></span>
            <span>Pass: <code className="font-mono text-blue-700 font-bold bg-white px-2 py-0.5 rounded border border-blue-200">Admin@1234</code></span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="admin-login-email" className="block text-xs font-bold text-slate-700 mb-1.5">
              Official Email <span className="text-rose-600">*</span>
            </label>
            <input
              id="admin-login-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600 text-slate-900"
              required
            />
          </div>

          <div>
            <label htmlFor="admin-login-password" className="block text-xs font-bold text-slate-700 mb-1.5">
              Master Password <span className="text-rose-600">*</span>
            </label>
            <input
              id="admin-login-password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-600 text-slate-900"
              required
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full py-3.5 px-4 bg-slate-900 hover:bg-indigo-700 text-white text-sm font-black rounded-xl transition flex items-center justify-center gap-2 cursor-pointer ${
              loading ? 'opacity-70 cursor-not-allowed' : ''
            }`}
          >
            <Shield className="w-4 h-4" />
            <span>{loading ? 'Authenticating...' : 'Authenticate Officer Access'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
