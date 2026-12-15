import React from 'react';
import { Complaint, ComplaintStatus, User, ViewMode } from '../types';
import { getComplaintCategoryImage } from '../data/serviceVisuals';
import {
  ArrowLeft,
  Shield,
  Train,
  Calendar,
  UserCheck,
  FileText,
  Tag,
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
  const categoryImage = getComplaintCategoryImage(complaint.category);

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6 space-y-6">
      {/* Top Navigation */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <button
          onClick={onBack || (() => onNavigate(isAdmin ? 'admin-dashboard' : currentUser ? 'user-dashboard' : 'landing'))}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-white/95 hover:bg-blue-50 hover:text-blue-700 px-3.5 py-2 rounded-xl border border-slate-200 shadow-xs transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-blue-600" />
          <span>Back</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white/95 hover:bg-blue-50 hover:border-blue-300 text-slate-800 border border-slate-200 rounded-xl text-xs font-bold transition cursor-pointer print:hidden shadow-xs"
            title="Print Grievance Slip"
          >
            <FileText className="w-3.5 h-3.5 text-blue-600" />
            <span>Print Official Slip</span>
          </button>

          {complaint.status === 'Pending' && (
            <span className="inline-flex items-center gap-2 text-xs font-bold text-amber-800 bg-amber-50 px-3.5 py-1.5 rounded-xl border border-amber-200">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
              Status: Pending Review
            </span>
          )}
          {complaint.status === 'In Progress' && (
            <span className="inline-flex items-center gap-2 text-xs font-bold text-blue-800 bg-blue-50 px-3.5 py-1.5 rounded-xl border border-blue-200">
              <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
              Status: Dispatched
            </span>
          )}
          {complaint.status === 'Resolved' && (
            <span className="inline-flex items-center gap-2 text-xs font-bold text-emerald-800 bg-emerald-50 px-3.5 py-1.5 rounded-xl border border-emerald-200">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              Status: Resolved
            </span>
          )}
        </div>
      </div>

      {/* Main Grievance Card */}
      <div className="bg-white/95 rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-8 space-y-6">
        {/* Header Info */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-4">
            <img
              src={categoryImage}
              alt={complaint.category}
              className="w-16 h-16 rounded-2xl object-cover border border-slate-200 shrink-0 shadow-xs"
            />
            <div>
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Grievance Tracking ID
              </div>
              <h1 className="text-3xl font-extrabold font-mono tabular-nums text-slate-900 tracking-tight mt-0.5">
                {complaint.complaintId}
              </h1>
            </div>
          </div>

          <div className="text-left sm:text-right text-xs text-slate-500 tabular-nums">
            <div>Submitted: <strong className="text-slate-900">{complaint.createdAt}</strong></div>
            <div className="text-[11px] text-slate-400 mt-0.5">Synced: {complaint.updatedAt}</div>
          </div>
        </div>

        {/* Progress Timeline */}
        <div className="py-4 px-2">
          <div className="relative">
            <div className="absolute top-5 left-8 right-8 h-1 bg-slate-200 rounded-full" />
            <div
              className="absolute top-5 left-8 h-1 bg-gradient-to-r from-orange-500 via-blue-600 to-emerald-500 rounded-full transition-all duration-500"
              style={{ width: step === 1 ? '0%' : step === 2 ? '50%' : 'calc(100% - 4rem)' }}
            />

            <div className="relative flex justify-between items-center text-center">
              <div className="flex flex-col items-center">
                <div className="w-10 h-10 rounded-full bg-orange-600 text-white flex items-center justify-center font-black text-sm shadow-sm border-2 border-white">
                  ✓
                </div>
                <div className="text-xs font-bold text-slate-900 mt-2">Submitted</div>
                <div className="text-[10px] text-slate-500 tabular-nums">{complaint.createdAt.slice(0, 10)}</div>
              </div>

              <div className="flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shadow-sm border-2 border-white transition-colors ${
                    step >= 2 ? 'bg-blue-600 text-white font-black' : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {step >= 2 ? '✓' : '2'}
                </div>
                <div className={`text-xs font-bold mt-2 ${step >= 2 ? 'text-slate-900' : 'text-slate-400'}`}>
                  In Progress
                </div>
                <div className="text-[10px] text-slate-500">
                  {step >= 2 ? 'Dispatched' : 'Pending'}
                </div>
              </div>

              <div className="flex flex-col items-center">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center font-bold text-sm shadow-sm border-2 border-white transition-colors ${
                    step >= 3 ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400'
                  }`}
                >
                  {step >= 3 ? '✓' : '3'}
                </div>
                <div className={`text-xs font-bold mt-2 ${step >= 3 ? 'text-emerald-700' : 'text-slate-400'}`}>
                  Resolved
                </div>
                <div className="text-[10px] text-slate-500">
                  {step >= 3 ? 'Closed' : 'Open'}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Details Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-5 rounded-2xl border border-slate-200 text-xs">
          <div className="space-y-1">
            <span className="text-slate-500 font-medium flex items-center gap-1.5">
              <Train className="w-3.5 h-3.5 text-blue-600" /> Train Details:
            </span>
            <div className="font-bold text-slate-900 text-sm">{complaint.trainNumber}</div>
            {complaint.pnrNumber && (
              <div className="text-slate-600">PNR: <strong className="font-mono tabular-nums text-slate-900">{complaint.pnrNumber}</strong></div>
            )}
          </div>

          <div className="space-y-1">
            <span className="text-slate-500 font-medium flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-600" /> Journey Date:
            </span>
            <div className="font-bold text-slate-900 text-sm tabular-nums">{complaint.journeyDate}</div>
            {complaint.location && (
              <div className="text-slate-600">Location: <strong className="text-slate-900">{complaint.location}</strong></div>
            )}
          </div>

          <div className="space-y-1">
            <span className="text-slate-500 font-medium flex items-center gap-1.5">
              <Tag className="w-3.5 h-3.5 text-orange-600" /> Category:
            </span>
            <div className="font-bold text-slate-900 text-sm">{complaint.category}</div>
          </div>

          <div className="space-y-1">
            <span className="text-slate-500 font-medium flex items-center gap-1.5">
              <UserCheck className="w-3.5 h-3.5 text-teal-600" /> Passenger:
            </span>
            <div className="font-bold text-slate-900 text-sm">{complaint.passengerName}</div>
            <div className="text-slate-600">{complaint.passengerEmail} · {complaint.passengerMobile}</div>
          </div>
        </div>

        {/* Assigned Specialist */}
        {complaint.assignedWorkerName && (
          <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 space-y-2">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
                <span className="text-xs font-black uppercase tracking-wider text-emerald-800">
                  Gig Worker Dispatched by Officer
                </span>
              </div>
              {complaint.assignedWorkerMobile && (
                <a
                  href={`tel:${complaint.assignedWorkerMobile}`}
                  className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition shadow-xs"
                >
                  <span>Call {complaint.assignedWorkerName}</span>
                </a>
              )}
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-slate-700">
              <div>
                Specialist: <strong className="font-bold text-slate-900">{complaint.assignedWorkerName}</strong>
                {complaint.assignedWorkerSkill && (
                  <span className="text-slate-600 ml-1">({complaint.assignedWorkerSkill})</span>
                )}
              </div>
              <div className="text-[11px] text-emerald-700 font-semibold">
                Assigned to resolve grievance at coach &amp; berth.
              </div>
            </div>
          </div>
        )}

        {/* Uploaded Evidence */}
        {(complaint.imageUrl || complaint.voiceUrl) && (
          <div className="space-y-3 p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <div className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Incident Evidence
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {complaint.imageUrl && (
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-500 block">Photo Evidence</span>
                  <img
                    src={complaint.imageUrl}
                    alt="Uploaded incident evidence"
                    className="w-full h-44 object-cover rounded-xl border border-slate-200 bg-white"
                  />
                </div>
              )}
              {complaint.voiceUrl && (
                <div className="space-y-1.5 flex flex-col justify-center">
                  <span className="text-[11px] font-bold text-slate-500 block">Voice Note</span>
                  <audio src={complaint.voiceUrl} controls className="w-full h-10" />
                  {complaint.aiAnalysis?.transcribedText && (
                    <p className="text-[11px] text-slate-700 italic bg-white p-2 rounded-lg border border-slate-200">
                      "{complaint.aiAnalysis.transcribedText}"
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Subject & Description */}
        <div className="space-y-1.5">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Subject</div>
          <div className="text-base font-bold text-slate-900">{complaint.subject}</div>
        </div>

        <div className="space-y-1.5">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Statement</div>
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-700 leading-relaxed whitespace-pre-wrap">
            {complaint.description || 'No description provided.'}
          </div>
        </div>

        {complaint.aiAnalysis && (
          <div className="p-3.5 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1">
            <span className="font-bold block">AI Inspection Assessment:</span>
            <p className="text-[11px] text-slate-700">
              Severity: <strong className="text-slate-900">{complaint.aiAnalysis.severity}</strong> · Recommended Specialist: <strong className="text-blue-700">{complaint.aiAnalysis.recommendedRole}</strong>
            </p>
          </div>
        )}

        {isAdmin && (
          <div className="mt-6 pt-6 border-t border-slate-200 bg-slate-50 p-5 rounded-2xl space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
              <Shield className="w-4 h-4 text-blue-600" />
              <span>Officer Status Controls:</span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={() => onUpdateStatus(complaint.complaintId, 'Pending')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer ${
                  complaint.status === 'Pending'
                    ? 'bg-amber-600 text-white font-black shadow-xs'
                    : 'bg-white border border-slate-300 text-slate-700 hover:border-amber-400'
                }`}
              >
                Mark Pending
              </button>
              <button
                onClick={() => onUpdateStatus(complaint.complaintId, 'In Progress')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer ${
                  complaint.status === 'In Progress'
                    ? 'bg-blue-600 text-white font-black shadow-xs'
                    : 'bg-white border border-slate-300 text-slate-700 hover:border-blue-400'
                }`}
              >
                Mark In Progress
              </button>
              <button
                onClick={() => onUpdateStatus(complaint.complaintId, 'Resolved')}
                className={`px-3.5 py-1.5 text-xs font-bold rounded-xl transition cursor-pointer ${
                  complaint.status === 'Resolved'
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'bg-white border border-slate-300 text-slate-700 hover:border-emerald-400'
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
