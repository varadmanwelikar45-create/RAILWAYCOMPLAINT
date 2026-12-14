import React, { useState, useEffect } from 'react';
import { User, ViewMode, WorkerServiceRequest, Worker, WorkerSkillCategory, Complaint } from '../types';
import { ServiceDiscoveryMarketplace } from './ServiceDiscoveryMarketplace';
import { MutualGoogleMap } from './MutualGoogleMap';
import { AIVoiceAssistantModal } from './AIVoiceAssistantModal';
import { 
  CheckCircle2, 
  Phone, 
  Star, 
  X, 
  PlusCircle, 
  ArrowLeft, 
  Clock, 
  Briefcase, 
  ShieldCheck, 
  Sparkles, 
  Camera, 
  ShieldAlert, 
  FileCheck,
  Mic,
  Navigation
} from 'lucide-react';

interface UserDashboardProps {
  currentUser: User;
  complaints?: Complaint[];
  workerRequests?: WorkerServiceRequest[];
  workers?: Worker[];
  onSubmitComplaint?: (
    newComplaint: Omit<Complaint, 'id' | 'complaintId' | 'createdAt' | 'updatedAt'>
  ) => Promise<Complaint> | Complaint;
  onCancelWorkerRequest?: (requestId: string) => void;
  onSubmitWorkerFeedback?: (
    requestId: string,
    rating: number,
    comment: string,
    tags: string[]
  ) => Promise<{ success: boolean; message: string }>;
  onSelectWorkerForBooking?: (worker: Worker, category?: WorkerSkillCategory) => void;
  onNavigate: (view: ViewMode) => void;
  onRefreshData?: () => void;
  onRefreshWorkers?: () => Promise<void> | void;
  onBack?: () => void;
}

const QUICK_FEEDBACK_TAGS = [
  '⚡ Rapid Arrival',
  '🤝 Courteous & Humble',
  '🔧 Clean & Skilled Fix',
  '⏰ Reached Berth on Time',
  '📸 Verified Photo Proof',
  '👍 Highly Recommended'
];

export const UserDashboard: React.FC<UserDashboardProps> = ({
  currentUser,
  complaints = [],
  workerRequests = [],
  workers = [],
  onSubmitComplaint,
  onCancelWorkerRequest,
  onSubmitWorkerFeedback,
  onSelectWorkerForBooking,
  onNavigate,
  onRefreshData,
  onBack,
}) => {
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
  const [expandedMapId, setExpandedMapId] = useState<string | null>(null);

  const userBookings = (workerRequests || []).filter((r) => {
    if (!r) return false;
    const matchesId = currentUser?.id && r.passengerId === currentUser.id;
    const matchesEmail =
      currentUser?.email &&
      r.passengerEmail &&
      r.passengerEmail.toLowerCase().trim() === currentUser.email.toLowerCase().trim();
    return matchesId || matchesEmail;
  });

  const userComplaints = (complaints || []).filter((c) => {
    if (!c) return false;
    const matchesId = currentUser?.id && c.userId === currentUser.id;
    const matchesEmail =
      currentUser?.email &&
      c.passengerEmail &&
      c.passengerEmail.toLowerCase().trim() === currentUser.email.toLowerCase().trim();
    return matchesId || matchesEmail;
  });

  const activeBookings = userBookings.filter((r) =>
    ['Requested', 'Awaiting Worker Confirmation', 'Finding Worker', 'Worker Assigned', 'On the Way', 'Arrived at Station', 'Service In Progress'].includes(r.status)
  );
  const activeComplaints = userComplaints.filter((c) => c.status !== 'Resolved');

  const [activeTab, setActiveTab] = useState<'tracker' | 'marketplace' | 'history'>('tracker');
  const [photoProofModal, setPhotoProofModal] = useState<{
    title: string;
    before?: string;
    after?: string;
    notes?: string;
    workerName?: string;
    resolvedAt?: string;
  } | null>(null);

  const [feedbackModalReq, setFeedbackModalReq] = useState<WorkerServiceRequest | null>(null);
  const [feedbackRating, setFeedbackRating] = useState<number>(5);
  const [feedbackComment, setFeedbackComment] = useState<string>('');
  const [feedbackTags, setFeedbackTags] = useState<string[]>(['⚡ Rapid Arrival', '📸 Verified Photo Proof']);
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);

  useEffect(() => {
    const interval = setInterval(() => {
      onRefreshData?.();
    }, 6000);
    return () => clearInterval(interval);
  }, [onRefreshData]);

  const calculateSlaStatus = (item: Complaint | WorkerServiceRequest) => {
    const createdTime = new Date((item.createdAt || '').replace(' ', 'T')).getTime();
    if (isNaN(createdTime)) {
      return { minsRemaining: 120, isBreached: false, text: '120m left · Within SLA' };
    }
    const elapsedMins = Math.floor((Date.now() - createdTime) / 60000);
    const minsRemaining = Math.max(0, 120 - elapsedMins);
    const isBreached = minsRemaining <= 0;
    return {
      minsRemaining,
      isBreached,
      text: isBreached
        ? 'SLA Breached (>2h) · Auto-Escalated to Station Superintendent'
        : `${minsRemaining}m remaining (CAG 2h SLA)`,
    };
  };

  const handleSendFeedback = async () => {
    if (!feedbackModalReq || !onSubmitWorkerFeedback) return;
    setFeedbackSubmitting(true);
    try {
      await onSubmitWorkerFeedback(
        feedbackModalReq.requestId,
        feedbackRating,
        feedbackComment,
        feedbackTags
      );
      setFeedbackModalReq(null);
      setFeedbackComment('');
    } finally {
      setFeedbackSubmitting(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#111114] p-6 rounded-3xl border border-zinc-800">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            {onBack && (
              <button
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-800 bg-[#18181D] text-xs font-bold text-zinc-200 hover:text-white hover:border-blue-500/60 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-blue-400" />
                <span>Back</span>
              </button>
            )}
            <span className="text-[10px] font-black text-red-400 uppercase tracking-wider">
              PASSENGER PORTAL
            </span>
            <span className="text-xs text-zinc-400">
              · {currentUser.fullName} · {currentUser.mobile}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Railway Grievance &amp; Station Assistance
          </h1>
          <p className="text-xs text-zinc-400">
            Track verified on-ground technician resolution, inspect before-and-after photo proof, and coordinate during platform halts.
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <button
            onClick={() => setIsVoiceModalOpen(true)}
            className="flex-1 md:flex-none px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Mic className="w-4 h-4" />
            <span>Speak to AI Sahayak</span>
          </button>

          <button
            onClick={() => onNavigate('register-complaint')}
            className="flex-1 md:flex-none px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-black rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>AI Voice &amp; Photo Grievance</span>
          </button>

          <button
            onClick={() => onNavigate('book-worker')}
            className="flex-1 md:flex-none px-4 py-2.5 bg-[#18181D] hover:bg-blue-950/40 text-zinc-100 text-xs font-black rounded-xl transition flex items-center justify-center gap-2 cursor-pointer border border-zinc-800 hover:border-blue-500/60"
          >
            <PlusCircle className="w-4 h-4 text-blue-400" />
            <span>Book Station Sahayak</span>
          </button>
        </div>
      </div>

      {/* Primary Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 pb-2 text-xs font-bold">
        <button
          onClick={() => setActiveTab('tracker')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition cursor-pointer tabular-nums ${
            activeTab === 'tracker'
              ? 'bg-red-600 text-white'
              : 'text-zinc-400 hover:bg-[#18181D] hover:text-zinc-100'
          }`}
        >
          <Clock className={`w-3.5 h-3.5 ${activeTab === 'tracker' ? 'text-white' : 'text-red-500'}`} />
          <span>Active Grievances &amp; Resolution ({activeComplaints.length + activeBookings.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('marketplace')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition cursor-pointer ${
            activeTab === 'marketplace'
              ? 'bg-blue-600 text-white'
              : 'text-zinc-400 hover:bg-[#18181D] hover:text-zinc-100'
          }`}
        >
          <Briefcase className={`w-3.5 h-3.5 ${activeTab === 'marketplace' ? 'text-white' : 'text-blue-400'}`} />
          <span>Book Sahayak / Station Services</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition cursor-pointer tabular-nums ${
            activeTab === 'history'
              ? 'bg-blue-600 text-white'
              : 'text-zinc-400 hover:bg-[#18181D] hover:text-zinc-100'
          }`}
        >
          <FileCheck className={`w-3.5 h-3.5 ${activeTab === 'history' ? 'text-white' : 'text-blue-400'}`} />
          <span>Resolved History &amp; Evidence ({userComplaints.filter(c => c.status === 'Resolved').length + userBookings.filter(b => b.status === 'Completed').length})</span>
        </button>
      </div>

      {/* TAB 1: ACTIVE GRIEVANCES & LIVE RESOLUTION TRACKER */}
      {activeTab === 'tracker' && (
        <div className="space-y-6">
          {activeComplaints.length === 0 && activeBookings.length === 0 ? (
            <div className="bg-[#111114] rounded-3xl border border-zinc-800 p-10 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto" />
              <h3 className="text-base font-bold text-white">No Pending Grievances</h3>
              <p className="text-xs text-zinc-400 max-w-md mx-auto">
                You have no active unresolved grievances or pending bookings. Use "AI Voice &amp; Photo Grievance" or "Book Station Sahayak" if you require assistance during your journey.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              
              {/* COMPLAINTS (AI GRIEVANCES) */}
              {activeComplaints.map((c) => {
                const sla = calculateSlaStatus(c);
                const isEmergency = c.priority === 'Emergency' || c.severity === 'Urgent';

                return (
                  <div
                    key={c.complaintId}
                    className="bg-[#111114] rounded-2xl border border-zinc-800 p-5 space-y-4 hover:border-red-600/60 transition"
                  >
                    {/* Header Row */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-800">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-red-400 tabular-nums">
                          #{c.complaintId}
                        </span>
                        {c.railMadadRef && (
                          <span className="font-mono text-[10px] font-black bg-blue-950/60 text-blue-300 px-2 py-0.5 rounded border border-blue-700/50" title="Linked RailMadad Grievance ID">
                            RailMadad: {c.railMadadRef}
                          </span>
                        )}
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                          isEmergency
                            ? 'bg-red-950/70 text-red-300 border border-red-700/70'
                            : c.priority === 'High'
                            ? 'bg-amber-950/60 text-amber-300 border border-amber-700/60'
                            : 'bg-blue-950/60 text-blue-300 border border-blue-700/50'
                        }`}>
                          Priority: {c.priority || c.severity || 'Medium'}
                        </span>
                      </div>

                      {/* CAG 2-Hour SLA Timer */}
                      <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold tabular-nums ${
                        sla.isBreached
                          ? 'bg-red-950/60 text-red-300 border border-red-700/60'
                          : sla.minsRemaining <= 30
                          ? 'bg-amber-950/60 text-amber-300 border border-amber-700/60'
                          : 'bg-emerald-950/50 text-emerald-300 border border-emerald-800/60'
                      }`}>
                        <Clock className="w-3.5 h-3.5" />
                        <span>{sla.text}</span>
                      </div>
                    </div>

                    {/* Safety Alert for Emergency Cases */}
                    {isEmergency && (
                      <div className="p-3 bg-red-950/50 border border-red-700/60 rounded-xl text-xs text-red-200 flex items-center gap-2 font-medium">
                        <ShieldAlert className="w-4 h-4 text-red-400 shrink-0" />
                        <span>
                          <strong>RPF Emergency Escalation Active:</strong> This priority grievance has been forwarded directly to the Railway Protection Force (Helpline 139) &amp; Station Superintendent for immediate intervention.
                        </span>
                      </div>
                    )}

                    {/* Problem Description & Train Location */}
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                      <div className="md:col-span-8 space-y-1.5">
                        <h4 className="text-sm font-black text-white">{c.subject}</h4>
                        <p className="text-zinc-400 leading-relaxed">{c.description}</p>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400 pt-1">
                          <span>Train: <strong className="text-zinc-100">{c.trainNumber}</strong></span>
                          <span>·</span>
                          <span>Category: <strong className="text-zinc-100">{c.category}</strong></span>
                          {c.location && (
                            <>
                              <span>·</span>
                              <span>Coach/Berth: <strong className="text-zinc-100">{c.location}</strong></span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Specialist Assignment Status */}
                      <div className="md:col-span-4 bg-[#18181D] p-3.5 rounded-xl border border-zinc-800 flex flex-col justify-between space-y-2.5">
                        <div>
                          <span className="text-[10px] text-zinc-400 font-bold block uppercase tracking-wider">
                            On-Ground Specialist
                          </span>
                          {c.assignedWorkerName ? (
                            <div className="mt-1 space-y-1">
                              <span className="text-xs font-black text-white block">
                                {c.assignedWorkerName}
                              </span>
                              <span className="text-[11px] text-blue-400 block font-semibold">
                                {c.assignedWorkerSkill || 'Station Duty Technician'}
                              </span>
                              {c.assignedWorkerMobile && (
                                <a
                                  href={`tel:${c.assignedWorkerMobile}`}
                                  className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 hover:underline"
                                >
                                  <Phone className="w-3 h-3" />
                                  <span>Call: {c.assignedWorkerMobile}</span>
                                </a>
                              )}
                            </div>
                          ) : (
                            <div className="mt-1 space-y-1">
                              <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-700/60">
                                <Clock className="w-3 h-3" />
                                <span>Awaiting Officer Dispatch</span>
                              </div>
                              <p className="text-[11px] text-zinc-400">
                                Control Room officer is verifying complaint &amp; selecting authorized specialist.
                              </p>
                            </div>
                          )}
                        </div>

                        <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
                          <span className="text-[10px] text-zinc-400">Stage:</span>
                          <span className={`text-[11px] font-bold px-2 py-0.5 rounded ${
                            c.status === 'In Progress'
                              ? 'bg-blue-950/60 text-blue-300 border border-blue-700/60'
                              : 'bg-amber-950/60 text-amber-300 border border-amber-700/60'
                          }`}>
                            {c.status === 'Pending' ? 'Transmitted to Officer' : c.status}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Google Maps Mutual Tracking View for Complaint */}
                    {c.assignedWorkerName && (
                      <div className="pt-2 border-t border-zinc-800">
                        <button
                          onClick={() => setExpandedMapId(expandedMapId === c.complaintId ? null : c.complaintId)}
                          className="w-full py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>
                            {expandedMapId === c.complaintId
                              ? 'Hide Live Google Map'
                              : `Live Google Maps: Track ${c.assignedWorkerName} Approaching Coach`}
                          </span>
                        </button>

                        {expandedMapId === c.complaintId && (
                          <div className="mt-3">
                            <MutualGoogleMap
                              userRole="passenger"
                              requestId={c.complaintId}
                              trainNumber={c.trainNumber}
                              coachNumber={c.location?.split(',')[0]?.trim() || 'Coach B3'}
                              seatNumber={c.location?.split(',')[1]?.trim() || 'Berth 24'}
                              stationName="New Delhi Junction"
                              stationCode="NDLS"
                              passengerName={c.passengerName}
                              workerName={c.assignedWorkerName}
                              workerSkill={c.assignedWorkerSkill || 'Station Duty Technician'}
                              workerStatusText="En route along Platform 2 to Coach"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* BOOKINGS (SAHAYAK DIRECT CALLS) */}
              {activeBookings.map((b) => {
                const sla = calculateSlaStatus(b);
                return (
                  <div
                    key={b.requestId}
                    className="bg-[#111114] rounded-2xl border border-zinc-800 p-5 space-y-4 hover:border-blue-500/60 transition"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-zinc-800">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-blue-400 tabular-nums">
                          #{b.requestId}
                        </span>
                        <span className="font-bold text-xs text-white">
                          {b.serviceCategory}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-blue-950/60 text-blue-300 border border-blue-700/60">
                          Stage: {b.status}
                        </span>
                        <span className="text-xs text-zinc-400 font-mono tabular-nums">
                          {sla.text}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                      <div className="md:col-span-8 space-y-1.5">
                        <p className="text-zinc-200 leading-relaxed">"{b.description}"</p>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-zinc-400">
                          <span>Train: <strong className="text-zinc-100">{b.trainNumber}</strong></span>
                          <span>·</span>
                          <span>Coach: <strong className="text-zinc-100">{b.coachNumber || 'B3'}</strong> (Berth {b.seatNumber || '24'})</span>
                          <span>·</span>
                          <span>Halt Station: <strong className="text-zinc-100">{b.stationName}</strong></span>
                        </div>
                      </div>

                      <div className="md:col-span-4 bg-[#18181D] p-3 rounded-xl border border-zinc-800 flex flex-col justify-between space-y-2">
                        <div>
                          <span className="text-[10px] text-zinc-400 font-bold block uppercase tracking-wider">
                            Sahayak on Duty
                          </span>
                          <span className="text-xs font-black text-white block mt-0.5">
                            {b.assignedWorkerName || 'Broadcasting to Station Hub'}
                          </span>
                          {b.assignedWorkerMobile && (
                            <a
                              href={`tel:${b.assignedWorkerMobile}`}
                              className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400 hover:underline mt-1"
                            >
                              <Phone className="w-3 h-3" />
                              <span>{b.assignedWorkerMobile}</span>
                            </a>
                          )}
                        </div>

                        {onCancelWorkerRequest && (
                          <button
                            onClick={() => onCancelWorkerRequest(b.requestId)}
                            className="text-[11px] text-red-400 hover:underline self-start cursor-pointer font-semibold pt-1"
                          >
                            Cancel Request
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Google Maps Mutual Tracking for Booking */}
                    {b.assignedWorkerName && (
                      <div className="pt-2 border-t border-zinc-800">
                        <button
                          onClick={() => setExpandedMapId(expandedMapId === b.requestId ? null : b.requestId)}
                          className="w-full py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>
                            {expandedMapId === b.requestId
                              ? 'Hide Live Google Map'
                              : `Live Google Maps: Track Sahayak ${b.assignedWorkerName} on Platform`}
                          </span>
                        </button>

                        {expandedMapId === b.requestId && (
                          <div className="mt-3">
                            <MutualGoogleMap
                              userRole="passenger"
                              requestId={b.requestId}
                              trainNumber={b.trainNumber}
                              coachNumber={b.coachNumber || 'B3'}
                              seatNumber={b.seatNumber || 'Berth 24'}
                              stationName={b.stationName || 'New Delhi Junction'}
                              stationCode={b.stationCode || 'NDLS'}
                              passengerName={b.passengerName}
                              workerName={b.assignedWorkerName}
                              workerSkill={b.serviceCategory}
                              workerStatusText={b.status}
                              passengerLocation={b.passengerLocation}
                              workerLocation={b.workerLocation}
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

            </div>
          )}
        </div>
      )}

      {/* TAB 2: FIND SAHAYAK / STATION SERVICES MARKETPLACE */}
      {activeTab === 'marketplace' && (
        <div className="space-y-4">
          <ServiceDiscoveryMarketplace
            workers={workers}
            onSelectWorkerForBooking={
              onSelectWorkerForBooking ||
              (() => {
                onNavigate('book-worker');
              })
            }
          />
        </div>
      )}

      {/* TAB 3: RESOLVED HISTORY & BEFORE-AND-AFTER PHOTO PROOF */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          <div className="bg-[#18181D] border border-zinc-800 rounded-2xl p-4 flex items-center justify-between text-xs text-zinc-300">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>
                <strong className="text-white">Audit Resolution Redressal:</strong> Every resolved task requires verified proof so passenger satisfaction is guaranteed (resolving CAG finding).
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Resolved Complaints */}
            {userComplaints.filter(c => c.status === 'Resolved').map((c) => (
              <div key={c.complaintId} className="bg-[#111114] rounded-2xl border border-zinc-800 p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                  <span className="font-mono text-xs font-bold text-red-400 tabular-nums">#{c.complaintId}</span>
                  <span className="text-[10px] font-bold bg-emerald-950/60 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded">
                    Verified Resolved
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-black text-white">{c.subject}</h4>
                  <p className="text-[11px] text-zinc-400 mt-0.5">{c.description}</p>
                </div>

                <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
                  <span className="text-[11px] text-zinc-400">
                    By: {c.assignedWorkerName || 'Station Technician'}
                  </span>
                  {(c.resolutionProofUrl || c.beforeProofUrl) && (
                    <button
                      onClick={() => setPhotoProofModal({
                        title: c.subject,
                        before: c.beforeProofUrl || c.imageUrl,
                        after: c.resolutionProofUrl,
                        notes: c.resolutionNotes,
                        workerName: c.assignedWorkerName || undefined,
                        resolvedAt: c.resolvedAt,
                      })}
                      className="px-2.5 py-1 bg-red-600 text-white text-[11px] font-bold rounded-lg flex items-center gap-1.5 cursor-pointer hover:bg-red-700 transition"
                    >
                      <Camera className="w-3 h-3" />
                      <span>Inspect Photo Proof</span>
                    </button>
                  )}
                </div>
              </div>
            ))}

            {/* Completed Bookings */}
            {userBookings.filter(b => b.status === 'Completed').map((b) => (
              <div key={b.requestId} className="bg-[#111114] rounded-2xl border border-zinc-800 p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                  <span className="font-mono text-xs font-bold text-blue-400 tabular-nums">#{b.requestId}</span>
                  <span className="text-[10px] font-bold bg-emerald-950/60 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded">
                    Completed
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-black text-white">{b.serviceCategory}</h4>
                  <p className="text-[11px] text-zinc-400 mt-0.5">"{b.description}"</p>
                </div>

                <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
                  {b.feedback ? (
                    <div className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-current" />
                      <span>Rated {b.feedback.rating}/5</span>
                    </div>
                  ) : (
                    <button
                      onClick={() => setFeedbackModalReq(b)}
                      className="px-2.5 py-1 bg-blue-600 text-white text-[11px] font-bold rounded-lg cursor-pointer hover:bg-blue-700 transition"
                    >
                      Rate Specialist &rarr;
                    </button>
                  )}

                  {(b.resolutionProofUrl || b.afterPhotoUrl || b.beforePhotoUrl) && (
                    <button
                      onClick={() => setPhotoProofModal({
                        title: b.serviceCategory,
                        before: b.beforePhotoUrl,
                        after: b.resolutionProofUrl || b.afterPhotoUrl,
                        notes: b.resolutionSummary || b.completionNotes,
                        workerName: b.assignedWorkerName || undefined,
                        resolvedAt: b.completedAt,
                      })}
                      className="px-2.5 py-1 bg-[#18181D] border border-zinc-700 text-zinc-100 text-[11px] font-bold rounded-lg flex items-center gap-1.5 cursor-pointer hover:border-blue-500 transition"
                    >
                      <Camera className="w-3 h-3 text-blue-400" />
                      <span>View Proof</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MODAL: BEFORE-AND-AFTER PHOTO PROOF VIEWER */}
      {photoProofModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#111114] rounded-3xl max-w-2xl w-full p-6 space-y-4 border border-zinc-800 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Camera className="w-5 h-5 text-red-500" />
                <h3 className="text-base font-black text-white">Verified Photo Proof of Resolution</h3>
              </div>
              <button
                onClick={() => setPhotoProofModal(null)}
                className="text-zinc-400 hover:text-white cursor-pointer p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-xs text-zinc-400">
              Task: <strong className="text-white">{photoProofModal.title}</strong>
              {photoProofModal.workerName && (
                <span> · Resolved by: <strong className="text-white">{photoProofModal.workerName}</strong></span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-zinc-400 block uppercase">Before Maintenance</span>
                {photoProofModal.before ? (
                  <img
                    src={photoProofModal.before}
                    alt="Before Maintenance"
                    className="w-full h-48 object-cover rounded-2xl border border-zinc-800 bg-[#18181D]"
                  />
                ) : (
                  <div className="w-full h-48 rounded-2xl border border-dashed border-zinc-700 flex items-center justify-center text-xs text-zinc-500 bg-[#18181D]">
                    Initial passenger report image
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <span className="text-[11px] font-bold text-emerald-400 block uppercase">After Resolution (Sahayak Proof)</span>
                {photoProofModal.after ? (
                  <img
                    src={photoProofModal.after}
                    alt="After Resolution"
                    className="w-full h-48 object-cover rounded-2xl border-2 border-emerald-600/70 bg-[#18181D]"
                  />
                ) : (
                  <div className="w-full h-48 rounded-2xl border border-dashed border-zinc-700 flex items-center justify-center text-xs text-zinc-500 bg-[#18181D]">
                    No after photo attached
                  </div>
                )}
              </div>
            </div>

            {photoProofModal.notes && (
              <div className="p-3 bg-[#18181D] rounded-xl border border-zinc-800 text-xs text-zinc-200">
                <span className="font-bold text-zinc-400 block mb-0.5">Technician Resolution Summary:</span>
                "{photoProofModal.notes}"
              </div>
            )}

            <button
              onClick={() => setPhotoProofModal(null)}
              className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl cursor-pointer transition"
            >
              Close Proof Viewer
            </button>
          </div>
        </div>
      )}

      {/* MODAL: PASSENGER RATING & REVIEW */}
      {feedbackModalReq && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#111114] rounded-3xl max-w-md w-full p-6 space-y-4 border border-zinc-800 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <h3 className="text-base font-black text-white">Rate Station Sahayak</h3>
              <button
                onClick={() => setFeedbackModalReq(null)}
                className="text-zinc-400 hover:text-white cursor-pointer p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-center py-2 space-y-1">
              <span className="text-xs text-zinc-400">Specialist:</span>
              <div className="text-sm font-black text-white">{feedbackModalReq.assignedWorkerName}</div>
              <span className="text-[11px] text-red-400 block font-semibold">{feedbackModalReq.serviceCategory}</span>

              <div className="flex items-center justify-center gap-2 pt-3">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setFeedbackRating(star)}
                    className="p-1 cursor-pointer transition transform hover:scale-110"
                  >
                    <Star
                      className={`w-7 h-7 ${
                        star <= feedbackRating
                          ? 'text-amber-400 fill-current'
                          : 'text-zinc-700'
                      }`}
                    />
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-bold text-zinc-400">Select Feedback Tags:</span>
              <div className="flex flex-wrap gap-1.5">
                {QUICK_FEEDBACK_TAGS.map((tag) => {
                  const isSelected = feedbackTags.includes(tag);
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setFeedbackTags((prev) =>
                          isSelected ? prev.filter((t) => t !== tag) : [...prev, tag]
                        );
                      }}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                        isSelected
                          ? 'bg-red-950/60 border-red-600/70 text-red-300'
                          : 'bg-[#18181D] border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="passenger-feedback-comment" className="block text-xs font-bold text-zinc-400 mb-1">
                Comments (Optional)
              </label>
              <textarea
                id="passenger-feedback-comment"
                rows={2}
                value={feedbackComment}
                onChange={(e) => setFeedbackComment(e.target.value)}
                placeholder="How was the resolution quality at your coach?"
                className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-700 bg-[#18181D] focus:outline-none focus:ring-2 focus:ring-red-600 text-zinc-100 placeholder:text-zinc-500"
              />
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFeedbackModalReq(null)}
                className="flex-1 py-2.5 border border-zinc-700 text-zinc-300 text-xs font-bold rounded-xl hover:bg-[#18181D] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={feedbackSubmitting}
                onClick={handleSendFeedback}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-black rounded-xl transition cursor-pointer disabled:opacity-60"
              >
                {feedbackSubmitting ? 'Submitting...' : 'Submit Rating'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* AI Voice Assistant Modal */}
      {isVoiceModalOpen && (
        <AIVoiceAssistantModal
          currentUser={currentUser}
          isOpen={isVoiceModalOpen}
          onClose={() => {
            setIsVoiceModalOpen(false);
            onRefreshData?.();
          }}
          onSubmitGrievance={async (newComplaint) => {
            if (onSubmitComplaint) {
              return await Promise.resolve(onSubmitComplaint(newComplaint));
            }
            const res = await fetch('/api/complaints', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(newComplaint),
            });
            const data = await res.json();
            onRefreshData?.();
            return data.complaint;
          }}
          onComplaintCreated={() => {
            setActiveTab('tracker');
            onRefreshData?.();
          }}
        />
      )}

    </div>
  );
};
