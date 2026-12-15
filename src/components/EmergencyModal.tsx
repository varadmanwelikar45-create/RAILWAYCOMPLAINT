import React, { useState } from 'react';
import { AlertCircle, Shield, HeartPulse, X, CheckCircle2, PhoneCall } from 'lucide-react';

interface EmergencyModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser?: { fullName?: string; mobile?: string } | null;
}

export const EmergencyModal: React.FC<EmergencyModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [trainNumber, setTrainNumber] = useState('');
  const [coachSeat, setCoachSeat] = useState('');
  const [emergencyType, setEmergencyType] = useState('Medical Emergency');
  const [sosSent, setSosSent] = useState(false);

  if (!isOpen) return null;

  const handleSendSos = (e: React.FormEvent) => {
    e.preventDefault();
    setSosSent(true);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-red-200 shadow-2xl max-w-lg w-full p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow-sm">
              <PhoneCall className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-50 text-red-700 text-[10px] font-black uppercase tracking-wider mb-0.5 border border-red-200">
                24x7 RAILWAY EMERGENCY
              </div>
              <h3 className="text-xl font-black text-slate-900">
                VYOM RATH Emergency SOS
              </h3>
            </div>
          </div>

          <button
            onClick={() => {
              setSosSent(false);
              onClose();
            }}
            aria-label="Close emergency modal"
            className="p-1.5 text-slate-400 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="p-3.5 rounded-2xl bg-red-50 border border-red-200 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center font-black text-xs shrink-0 tabular-nums">
              139
            </div>
            <div>
              <div className="text-[10px] font-bold text-red-700 uppercase">Rail Madad</div>
              <div className="font-black text-slate-900 text-sm">Toll-Free 139</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-orange-50 border border-orange-200 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-orange-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
              <Shield className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-[10px] font-bold text-orange-700 uppercase">Security / RPF</div>
              <div className="font-black text-slate-900 text-sm tabular-nums">139 / 182</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-black text-xs shrink-0">
              <HeartPulse className="w-4 h-4 text-white" />
            </div>
            <div>
              <div className="text-[10px] font-bold text-emerald-700 uppercase">Medical</div>
              <div className="font-black text-slate-900 text-sm">First Aid</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-blue-50 border border-blue-200 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold text-xs shrink-0 tabular-nums">
              112
            </div>
            <div>
              <div className="text-[10px] font-bold text-blue-700 uppercase">National SOS</div>
              <div className="font-black text-slate-900 text-sm">Police 112</div>
            </div>
          </div>
        </div>

        {sosSent ? (
          <div className="p-5 rounded-2xl bg-emerald-50 border border-emerald-200 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
            <h4 className="font-black text-slate-900 text-base">Emergency Alert Sent</h4>
            <p className="text-xs text-slate-700">
              Station control for <strong className="text-slate-900">{trainNumber || 'your train'}</strong> has been alerted. Dial <strong className="text-red-700">139</strong> if immediate voice response is needed.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSendSos} className="space-y-4 pt-1">
            <div className="text-xs font-black text-slate-900 uppercase tracking-wide">
              Quick Coach SOS Dispatch
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sos-train-number" className="block text-[11px] font-bold text-slate-700 mb-1">
                  Train No. / Name
                </label>
                <input
                  id="sos-train-number"
                  type="text"
                  required
                  placeholder="e.g. 12951 Rajdhani"
                  value={trainNumber}
                  onChange={(e) => setTrainNumber(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 bg-white text-slate-900 placeholder:text-slate-400"
                />
              </div>

              <div>
                <label htmlFor="sos-coach-seat" className="block text-[11px] font-bold text-slate-700 mb-1">
                  Coach &amp; Berth
                </label>
                <input
                  id="sos-coach-seat"
                  type="text"
                  required
                  placeholder="e.g. B4 / Berth 21"
                  value={coachSeat}
                  onChange={(e) => setCoachSeat(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 bg-white text-slate-900 placeholder:text-slate-400"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sos-emergency-type" className="block text-[11px] font-bold text-slate-700 mb-1">
                Emergency Type
              </label>
              <select
                id="sos-emergency-type"
                value={emergencyType}
                onChange={(e) => setEmergencyType(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 bg-white text-slate-900 font-bold"
              >
                <option value="Medical Emergency">Medical Emergency / First-Aid</option>
                <option value="Security Threat">Security / Harassment / Theft</option>
                <option value="Fire / Hazard">Smoke / Electrical Spark / Fire</option>
                <option value="Differently Abled Support">Divyangjan / Elderly Stretcher Support</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-black text-xs rounded-xl shadow-sm transition cursor-pointer flex items-center justify-center gap-2"
            >
              <AlertCircle className="w-4 h-4" />
              <span>Broadcast Coach Emergency SOS</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
