import React from 'react';
import { Complaint, ComplaintStatus, User, ViewMode } from '../types';
import { 
  ArrowLeft, 
  Shield, 
  Train, 
  Calendar, 
  UserCheck, 
  FileText,
  Tag
} from 'lucide-react';

interface ComplaintDetailsProps {
  complaint: Complaint;
  currentUser: User | null;
  onUpdateStatus: (complaintId: string, newStatus: ComplaintStatus) => void;
  onNavigate: (view: ViewMode) => void;
  onBack?: () => void;
}

export const ComplaintDetails: React.FC<ComplaintDetailsProps> = ({
  complaint,
  currentUser,
  onUpdateStatus,
  onNavigate,
  onBack,
}) => {
  const isAdmin = currentUser?.isAdmin || false;

  const getStepProgress = () => {
    if (complaint.status === 'Pending') return 1;
    if (complaint.status === 'In Progress') return 2;
    return 3;
  };

  const step = getStepProgress();

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      
      {/* Top Navigation */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <button
          onClick={onBack || (() => onNavigate(isAdmin ? 'admin-dashboard' : currentUser ? 'user-dashboard' : 'landing'))}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-zinc-300 hover:text-blue-400 transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-blue-400" />
          <span>Back</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#18181D] hover:bg-zinc-800 hover:border-blue-500/60 text-zinc-100 border border-zinc-700 rounded-xl text-xs font-bold transition cursor-pointer print:hidden shadow-sm"
            title="Print Grievance Acknowledgment Slip"
          >
            <FileText className="w-3.5 h-3.5 text-blue-400" />
            <span>Print Official Slip</span>
          </button>

          {complaint.status === 'Pending' && (
            <span className="inline-flex items-center gap-2 text-xs font-bold text-amber-300 bg-amber-950/60 px-3.5 py-1.5 rounded-xl border border-amber-700/60">
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></span>
              Status: Pending Review
            </span>
          )}
          {complaint.status === 'In Progress' && (
            <span className="inline-flex items-center gap-2 text-xs font-bold text-blue-300 bg-blue-950/60 px-3.5 py-1.5 rounded-xl border border-blue-700/60">
              <span className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>
              Status: In Progress (Dispatched)
            </span>
          )}
          {complaint.status === 'Resolved' && (
            <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-300 bg-emerald-950/60 px-3.5 py-1.5 rounded-xl border border-emerald-700/60">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              Status: Resolved
            </span>
          )}
        </div>
      </div>

      {/* Main Grievance Card */}
      <div className="bg-[#111114] rounded-3xl border border-zinc-800 shadow-2xl p-6 sm:p-8 space-y-6">
        
        {/* Header Info */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pb-6 border-b border-zinc-800">
          <div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-zinc-400">
              Grievance Tracking Number
            </div>
            <h1 className="text-3xl font-extrabold font-mono tabular-nums text-white tracking-tight mt-0.5">
              {complaint.complaintId}
            </h1>
          </div>

          <div className="text-left sm:text-right text-xs text-zinc-400 tabular-nums">
            <div>Submitted: <strong className="text-zinc-100">{complaint.createdAt}</strong></div>
            <div className="text-[11px] text-zinc-500 mt-0.5">Last Synced: {complaint.updatedAt}</div>
          </div>
        </div>

        {/* Polished Multi-Stage Progress Timeline */}
        <div className="py-4 px-2">
          <div className="relative">
            {/* Background Line */}
            <div className="absolute top-5 left-8 right-8 h-1 bg-zinc-800 rounded-full"></div>
            {/* Active Crimson-Blue Progress Line */}
            <div
              className="absolute top-5 left-8 h-1 bg-gradient-to-r from-red-600 to-blue-500 rounded-full transition-all duration-500"
              style={{ width: step === 1 ? '0%' : step === 2 ? '50%' : 'calc(100% - 4rem)' }}
            ></div>

            {/* Steps Grid */}
            <div className="relative flex justify-between items-center text-center">
              
              {/* Step 1: Submitted */}
              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-red-600 text-white flex items-center justify-center font-black text-sm shadow-sm border-2 border-[#111114]">
                  ✓
                </div>
                <div className="text-xs font-bold text-white mt-2">Submitted</div>
                <div className="text-[10px] text-zinc-400 tabular-nums">{complaint.createdAt.slice(0, 10)}</div>
              </div>

              {/* Step 2: Under Review / In Progress */}
              <div className="flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shadow-sm border-2 border-[#111114] transition-colors ${
                    step >= 2 ? 'bg-blue-600 text-white font-black' : 'bg-[#18181D] text-zinc-500 border-zinc-700'
                  }`}
                >
                  {step >= 2 ? '✓' : '2'}
                </div>
                <div className={`text-xs font-bold mt-2 ${step >= 2 ? 'text-white' : 'text-zinc-500'}`}>
                  In Progress
                </div>
                <div className="text-[10px] text-zinc-400">
                  {step >= 2 ? 'Dispatched' : 'Awaiting Turn'}
                </div>
              </div>

              {/* Step 3: Resolved */}
              <div className="flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shadow-sm border-2 border-[#111114] transition-colors ${
                    step >= 3 ? 'bg-emerald-600 text-white' : 'bg-[#18181D] text-zinc-500 border-zinc-700'
                  }`}
                >
                  {step >= 3 ? '✓' : '3'}
                </div>
                <div className={`text-xs font-bold mt-2 ${step >= 3 ? 'text-emerald-400' : 'text-zinc-500'}`}>
                  Resolved
                </div>
                <div className="text-[10px] text-zinc-400">
                  {step >= 3 ? 'Grievance Closed' : 'Pending Closure'}
                </div>
              </div>

            </div>
          </div>
        </div>

        {/* Detailed Fields Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#18181D] p-5 rounded-2xl border border-zinc-800 text-xs">
          
          <div className="space-y-1">
            <span className="text-zinc-400 font-medium flex items-center gap-1.5">
              <Train className="w-3.5 h-3.5 text-blue-400" /> Train Details:
            </span>
            <div className="font-bold text-white text-sm">{complaint.trainNumber}</div>
            {complaint.pnrNumber && (
              <div className="text-zinc-400">PNR: <strong className="font-mono tabular-nums text-zinc-100">{complaint.pnrNumber}</strong></div>
            )}
          </div>

          <div className="space-y-1">
            <span className="text-zinc-400 font-medium flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-400" /> Journey Date:
            </span>
            <div className="font-bold text-white text-sm tabular-nums">{complaint.journeyDate}</div>
            {complaint.location && (
              <div className="text-zinc-400">Location: <strong className="text-zinc-100">{complaint.location}</strong></div>
            )}
          </div>

          <div className="space-y-1">
            <span className="text-zinc-400 font-medium flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-blue-400" /> Category:
            </span>
            <div className="font-bold text-white text-sm">{complaint.category}</div>
          </div>

          <div className="space-y-1">
            <span className="text-zinc-400 font-medium flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-blue-400" /> Passenger:
            </span>
            <div className="font-bold text-white text-sm">{complaint.passengerName}</div>
            <div className="text-zinc-400">{complaint.passengerEmail} · {complaint.passengerMobile}</div>
          </div>

        </div>

        {/* Assigned Specialist (Gig Worker connection) */}
        {complaint.assignedWorkerName && (
          <div className="p-4 rounded-2xl bg-emerald-950/30 border border-emerald-700/60 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" />
                <span className="text-xs font-black uppercase tracking-wider text-emerald-300">
                  Station Specialist Assigned by Government Officer
                </span>
              </div>
              {complaint.assignedWorkerMobile && (
                <a
                  href={`tel:${complaint.assignedWorkerMobile}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-2xs"
                >
                  <span>Call {complaint.assignedWorkerName}</span>
                </a>
              )}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-zinc-200">
              <div>
                Specialist: <strong className="font-bold text-white">{complaint.assignedWorkerName}</strong>
                {complaint.assignedWorkerSkill && (
                  <span className="text-zinc-400 ml-1">({complaint.assignedWorkerSkill})</span>
                )}
              </div>
              <div className="text-[11px] text-zinc-400">
                Dispatched to resolve grievance at your coach &amp; berth.
              </div>
            </div>
          </div>
        )}

        {/* Uploaded Evidence: Photo & Voice Note */}
        {(complaint.imageUrl || complaint.voiceUrl) && (
          <div className="space-y-3 p-4 rounded-2xl bg-[#18181D] border border-zinc-800">
            <div className="text-xs font-bold text-white uppercase tracking-wider">
              Incident Evidence Submitted by Passenger
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {complaint.imageUrl && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-zinc-400 block">Photo Evidence</span>
                  <img
                    src={complaint.imageUrl}
                    alt="Uploaded incident evidence"
                    className="w-full h-44 object-cover rounded-xl border border-zinc-700 bg-[#111114]"
                  />
                </div>
              )}
              {complaint.voiceUrl && (
                <div className="space-y-1.5 flex flex-col justify-center">
                  <span className="text-[11px] font-bold text-zinc-400 block">Voice Complaint Note</span>
                  <audio src={complaint.voiceUrl} controls className="w-full h-10" />
                  {complaint.aiAnalysis?.transcribedText && (
                    <p className="text-[11px] text-zinc-300 italic bg-[#111114] p-2 rounded-lg border border-zinc-800">
                      "{complaint.aiAnalysis.transcribedText}"
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Subject & Description */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
            Grievance Subject
          </div>
          <div className="text-base font-bold text-white">
            {complaint.subject}
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold text-zinc-400 uppercase tracking-wider">
            Detailed Statement
          </div>
          <div className="p-4 rounded-2xl bg-[#18181D] border border-zinc-800 text-xs text-zinc-200 leading-relaxed whitespace-pre-wrap">
            {complaint.description || 'No additional description provided.'}
          </div>
        </div>

        {/* AI Analysis Findings Tag Box */}
        {complaint.aiAnalysis && (
          <div className="p-3.5 rounded-xl bg-blue-950/35 border border-blue-700/50 text-xs text-blue-300 space-y-1">
            <span className="font-bold block">Railway AI Inspection Assessment:</span>
            <p className="text-[11px] text-zinc-300">
              Severity: <strong className="text-white">{complaint.aiAnalysis.severity}</strong> · Recommended Specialist: <strong className="text-white">{complaint.aiAnalysis.recommendedRole}</strong>
            </p>
          </div>
        )}

        {/* Admin Action Section */}
        {isAdmin && (
          <div className="mt-6 pt-6 border-t border-zinc-800 bg-[#18181D] p-5 rounded-2xl border border-zinc-800 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Shield className="w-4 h-4 text-blue-400" />
              <span>Officer Status Update:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => onUpdateStatus(complaint.complaintId, 'Pending')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer ${
                  complaint.status === 'Pending'
                    ? 'bg-amber-600 text-white font-black shadow-sm'
                    : 'bg-[#111114] border border-zinc-700 text-zinc-200 hover:border-amber-500/60'
                }`}
              >
                Mark Pending
              </button>
              <button
                onClick={() => onUpdateStatus(complaint.complaintId, 'In Progress')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer ${
                  complaint.status === 'In Progress'
                    ? 'bg-blue-600 text-white font-black shadow-sm'
                    : 'bg-[#111114] border border-zinc-700 text-zinc-200 hover:border-blue-500/60'
                }`}
              >
                Mark In Progress
              </button>
              <button
                onClick={() => onUpdateStatus(complaint.complaintId, 'Resolved')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer ${
                  complaint.status === 'Resolved'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'bg-[#111114] border border-zinc-700 text-zinc-200 hover:border-emerald-500/60'
                }`}
              >
                Mark Resolved
              </button>
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
