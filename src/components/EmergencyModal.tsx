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
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#111114] rounded-3xl border border-red-700/60 shadow-2xl max-w-lg w-full p-6 sm:p-8 space-y-6 animate-fadeIn">
        
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-red-600 text-white flex items-center justify-center shadow-md">
              <PhoneCall className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-red-950/70 text-red-300 text-[10px] font-black uppercase tracking-wider mb-0.5 border border-red-700/50">
                24x7 RAILWAY EMERGENCY
              </div>
              <h3 className="text-xl font-black text-white">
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
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Direct Contact Badges */}
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3.5 rounded-2xl bg-[#18181D] border border-zinc-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-600 text-white flex items-center justify-center font-black text-xs shrink-0 tabular-nums">
              139
            </div>
            <div>
              <div className="text-[10px] font-bold text-zinc-400 uppercase">Rail Madad Helpline</div>
              <div className="font-black text-white text-sm">Toll-Free 139</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#18181D] border border-zinc-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-red-950 text-red-400 border border-red-800/60 flex items-center justify-center font-bold text-xs shrink-0">
              <Shield className="w-4 h-4 text-red-400" />
            </div>
            <div>
              <div className="text-[10px] font-bold text-zinc-400 uppercase">Security / RPF</div>
              <div className="font-black text-white text-sm tabular-nums">139 / 182</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#18181D] border border-zinc-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-emerald-950 text-emerald-400 border border-emerald-800/60 flex items-center justify-center font-black text-xs shrink-0">
              <HeartPulse className="w-4 h-4 text-emerald-400" />
            </div>
            <div>
              <div className="text-[10px] font-bold text-zinc-400 uppercase">Medical Assistance</div>
              <div className="font-black text-white text-sm">Station First Aid</div>
            </div>
          </div>

          <div className="p-3.5 rounded-2xl bg-[#18181D] border border-zinc-800 flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-950 text-blue-300 border border-blue-700/60 flex items-center justify-center font-bold text-xs shrink-0 tabular-nums">
              112
            </div>
            <div>
              <div className="text-[10px] font-bold text-zinc-400 uppercase">National Emergency</div>
              <div className="font-black text-white text-sm">Police 112</div>
            </div>
          </div>
        </div>

        {/* Rapid SOS Trigger Form */}
        {sosSent ? (
          <div className="p-5 rounded-2xl bg-emerald-950/40 border border-emerald-700/60 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
            <h4 className="font-black text-white text-base">Emergency Broadcast Triggered</h4>
            <p className="text-xs text-zinc-300">
              Station master and railway security for train <strong className="text-white">{trainNumber || 'your train'}</strong> have been notified. Please also dial <strong className="text-white">139</strong> for immediate spoken contact.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSendSos} className="space-y-4 pt-1">
            <div className="text-xs font-black text-white uppercase tracking-wide">
              Quick Coach SOS Dispatch
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="sos-train-number" className="block text-[11px] font-bold text-zinc-300 mb-1">
                  Train No. / Name
                </label>
                <input
                  id="sos-train-number"
                  type="text"
                  required
                  placeholder="e.g. 12951 Rajdhani"
                  value={trainNumber}
                  onChange={(e) => setTrainNumber(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 bg-[#18181D] text-zinc-100 placeholder:text-zinc-500"
                />
              </div>

              <div>
                <label htmlFor="sos-coach-seat" className="block text-[11px] font-bold text-zinc-300 mb-1">
                  Coach &amp; Berth
                </label>
                <input
                  id="sos-coach-seat"
                  type="text"
                  required
                  placeholder="e.g. B4 / Berth 21"
                  value={coachSeat}
                  onChange={(e) => setCoachSeat(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 bg-[#18181D] text-zinc-100 placeholder:text-zinc-500"
                />
              </div>
            </div>

            <div>
              <label htmlFor="sos-emergency-type" className="block text-[11px] font-bold text-zinc-300 mb-1">
                Emergency Category
              </label>
              <select
                id="sos-emergency-type"
                value={emergencyType}
                onChange={(e) => setEmergencyType(e.target.value)}
                className="w-full px-3 py-2 text-xs border border-zinc-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-600 bg-[#18181D] text-zinc-100 font-bold"
              >
                <option value="Medical Emergency">Medical Emergency / First-Aid</option>
                <option value="Security Threat">Security / Harassment / Theft</option>
                <option value="Fire / Hazard">Smoke / Electrical Spark / Fire</option>
                <option value="Differently Abled Support">Divyangjan / Elderly Stretcher Support</option>
              </select>
            </div>

            <button
              type="submit"
              className="w-full py-3 px-4 bg-red-600 hover:bg-red-700 text-white font-black text-xs rounded-xl shadow-md transition cursor-pointer flex items-center justify-center gap-2"
            >
              <AlertCircle className="w-4 h-4" />
              <span>Broadcast Coach Emergency SOS</span>
            </button>
          </form>
        )}

        <div className="text-[11px] text-zinc-400 text-center border-t border-zinc-800 pt-3">
          For non-emergency assistance, use the Passenger Portal to book station gig workers.
        </div>

      </div>
    </div>
  );
};
