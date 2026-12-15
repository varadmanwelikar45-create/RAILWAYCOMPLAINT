import React, { useState, useEffect } from 'react';
import { User, ViewMode, WorkerServiceRequest, Worker, WorkerSkillCategory, Complaint } from '../types';
import { getComplaintCategoryImage } from '../data/serviceVisuals';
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
  Sparkles,
  Camera,
  ShieldAlert,
  FileCheck,
  Mic,
  Navigation,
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
  'Rapid Arrival',
  'Courteous & Polite',
  'Clean & Skilled Fix',
  'On Time',
  'Verified Proof',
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
  } | null>(null);

  const [feedbackModalReq, setFeedbackModalReq] = useState<WorkerServiceRequest | null>(null);
  const [feedbackRating, setFeedbackRating] = useState<number>(5);
  const [feedbackComment, setFeedbackComment] = useState<string>('');
  const [feedbackTags, setFeedbackTags] = useState<string[]>(['Rapid Arrival', 'Verified Proof']);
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
      return { minsRemaining: 120, isBreached: false, text: '120m left' };
    }
    const elapsedMins = Math.floor((Date.now() - createdTime) / 60000);
    const minsRemaining = Math.max(0, 120 - elapsedMins);
    const isBreached = minsRemaining <= 0;
    return {
      minsRemaining,
      isBreached,
      text: isBreached ? 'Escalated (>2h SLA)' : `${minsRemaining}m left (2h SLA)`,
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
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-white/95 p-6 rounded-3xl border border-slate-200 shadow-xs">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            {onBack && (
              <button
                onClick={onBack}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700 hover:text-blue-700 transition cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5 text-blue-600" />
                <span>Back</span>
              </button>
            )}
            <span className="text-[10px] font-black text-orange-600 uppercase tracking-wider">
              PASSENGER PORTAL
            </span>
            <span className="text-xs text-slate-600">
              · {currentUser.fullName} · {currentUser.mobile}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Passenger Assistance Hub
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <button
            onClick={() => setIsVoiceModalOpen(true)}
            className="flex-1 md:flex-none px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Mic className="w-4 h-4" />
            <span>AI Voice Assistant</span>
          </button>

          <button
            onClick={() => onNavigate('register-complaint')}
            className="flex-1 md:flex-none px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-black rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>Register Complaint</span>
          </button>

          <button
            onClick={() => onNavigate('book-worker')}
            className="flex-1 md:flex-none px-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-black rounded-xl transition flex items-center justify-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            <span>Book Worker</span>
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 text-xs font-bold">
        <button
          onClick={() => setActiveTab('tracker')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition cursor-pointer tabular-nums ${
            activeTab === 'tracker'
              ? 'bg-orange-600 text-white'
              : 'bg-white/80 text-slate-700 hover:bg-white border border-slate-200'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Active Tracker ({activeComplaints.length + activeBookings.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('marketplace')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition cursor-pointer ${
            activeTab === 'marketplace'
              ? 'bg-blue-600 text-white'
              : 'bg-white/80 text-slate-700 hover:bg-white border border-slate-200'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          <span>Services &amp; Workers</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-4 py-2 rounded-xl transition cursor-pointer tabular-nums ${
            activeTab === 'history'
              ? 'bg-teal-600 text-white'
              : 'bg-white/80 text-slate-700 hover:bg-white border border-slate-200'
          }`}
        >
          <FileCheck className="w-3.5 h-3.5" />
          <span>Resolved ({userComplaints.filter((c) => c.status === 'Resolved').length + userBookings.filter((b) => b.status === 'Completed').length})</span>
        </button>
      </div>

      {/* TAB 1: TRACKER */}
      {activeTab === 'tracker' && (
        <div className="space-y-4">
          {activeComplaints.length === 0 && activeBookings.length === 0 ? (
            <div className="bg-white/95 rounded-3xl border border-slate-200 p-10 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <h3 className="text-base font-bold text-slate-900">No Active Grievances or Bookings</h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto">
                Use AI Voice Assistant, Register Complaint, or Book Worker whenever you need help.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {activeComplaints.map((c) => {
                const sla = calculateSlaStatus(c);
                const isEmergency = c.priority === 'Emergency' || c.severity === 'Urgent';
                const catImg = getComplaintCategoryImage(c.category);

                return (
                  <div key={c.complaintId} className="bg-white/95 rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-orange-600 tabular-nums">
                          #{c.complaintId}
                        </span>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                          isEmergency ? 'bg-rose-100 text-rose-800' : 'bg-blue-100 text-blue-800'
                        }`}>
                          {c.priority || c.severity || 'Medium'}
                        </span>
                      </div>

                      <div className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-bold tabular-nums ${
                        sla.isBreached ? 'bg-rose-50 text-rose-700 border border-rose-200' : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      }`}>
                        <Clock className="w-3.5 h-3.5" />
                        <span>{sla.text}</span>
                      </div>
                    </div>

                    {isEmergency && (
                      <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-800 flex items-center gap-2 font-medium">
                        <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                        <span>Priority Escalation Active: Forwarded to RPF 139 &amp; Station Superintendent.</span>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                      <div className="md:col-span-8 flex items-start gap-3">
                        <img
                          src={c.imageUrl || catImg}
                          alt={c.category}
                          className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                        <div className="space-y-1">
                          <h4 className="text-sm font-black text-slate-900">{c.subject}</h4>
                          <p className="text-slate-600">{c.description}</p>
                          <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 pt-1">
                            <span>Train: <strong className="text-slate-900">{c.trainNumber}</strong></span>
                            <span>·</span>
                            <span>{c.category}</span>
                            {c.location && <span>· {c.location}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="md:col-span-4 bg-slate-50 p-3.5 rounded-xl border border-slate-200 flex flex-col justify-between space-y-2">
                        <div>
                          <span className="text-[10px] text-slate-500 font-bold block uppercase tracking-wider">
                            Assigned Specialist
                          </span>
                          {c.assignedWorkerName ? (
                            <div className="mt-1 space-y-1">
                              <span className="text-xs font-black text-slate-900 block">{c.assignedWorkerName}</span>
                              <span className="text-[11px] text-blue-700 block font-semibold">{c.assignedWorkerSkill}</span>
                              {c.assignedWorkerMobile && (
                                <a href={`tel:${c.assignedWorkerMobile}`} className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 hover:underline">
                                  <Phone className="w-3 h-3" />
                                  <span>{c.assignedWorkerMobile}</span>
                                </a>
                              )}
                            </div>
                          ) : (
                            <div className="mt-1 text-[11px] font-bold text-amber-700">
                              Sent to Officer Control &amp; Gig Workers
                            </div>
                          )}
                        </div>
                        <div className="pt-2 border-t border-slate-200 flex items-center justify-between text-[11px] font-bold">
                          <span className="text-slate-500">Status:</span>
                          <span className="text-blue-700">{c.status}</span>
                        </div>
                      </div>
                    </div>

                    {c.assignedWorkerName && (
                      <div className="pt-2 border-t border-slate-200">
                        <button
                          onClick={() => setExpandedMapId(expandedMapId === c.complaintId ? null : c.complaintId)}
                          className="w-full py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <Navigation className="w-3.5 h-3.5" />
                          <span>{expandedMapId === c.complaintId ? 'Hide Live Map' : `Track ${c.assignedWorkerName} Live`}</span>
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
                              workerSkill={c.assignedWorkerSkill || 'Station Technician'}
                              workerStatusText="En route to Coach"
                            />
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {activeBookings.map((b) => (
                <div key={b.requestId} className="bg-white/95 rounded-2xl border border-slate-200 shadow-xs p-5 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-200">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-bold text-blue-700 tabular-nums">#{b.requestId}</span>
                      <span className="font-bold text-xs text-slate-900">{b.serviceCategory}</span>
                    </div>
                    <span className="px-2.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                      {b.status}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-12 gap-4 text-xs">
                    <div className="md:col-span-8 space-y-1">
                      <p className="text-slate-700">"{b.description}"</p>
                      <div className="text-[11px] text-slate-500">
                        Train <strong className="text-slate-900">{b.trainNumber}</strong> · Coach <strong className="text-slate-900">{b.coachNumber || 'B3'}</strong> · {b.stationName}
                      </div>
                    </div>

                    <div className="md:col-span-4 bg-slate-50 p-3 rounded-xl border border-slate-200 flex flex-col justify-between space-y-2">
                      <div>
                        <span className="text-[10px] text-slate-500 font-bold block uppercase">Specialist</span>
                        <span className="text-xs font-black text-slate-900 block mt-0.5">
                          {b.assignedWorkerName || 'Finding Station Worker'}
                        </span>
                      </div>
                      {onCancelWorkerRequest && (
                        <button
                          onClick={() => onCancelWorkerRequest(b.requestId)}
                          className="text-[11px] text-rose-600 hover:underline self-start cursor-pointer font-semibold"
                        >
                          Cancel Request
                        </button>
                      )}
                    </div>
                  </div>

                  {b.assignedWorkerName && (
                    <div className="pt-2 border-t border-slate-200">
                      <button
                        onClick={() => setExpandedMapId(expandedMapId === b.requestId ? null : b.requestId)}
                        className="w-full py-2.5 px-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 cursor-pointer"
                      >
                        <Navigation className="w-3.5 h-3.5" />
                        <span>{expandedMapId === b.requestId ? 'Hide Live Map' : `Track ${b.assignedWorkerName} Live`}</span>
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
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: SERVICES & WORKERS */}
      {activeTab === 'marketplace' && (
        <ServiceDiscoveryMarketplace
          workers={workers}
          onSelectWorkerForBooking={
            onSelectWorkerForBooking ||
            (() => {
              onNavigate('book-worker');
            })
          }
        />
      )}

      {/* TAB 3: HISTORY */}
      {activeTab === 'history' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {userComplaints.filter((c) => c.status === 'Resolved').map((c) => (
            <div key={c.complaintId} className="bg-white/95 rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-mono text-xs font-bold text-orange-600 tabular-nums">#{c.complaintId}</span>
                <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">Resolved</span>
              </div>
              <h4 className="text-xs font-black text-slate-900">{c.subject}</h4>
              <p className="text-[11px] text-slate-600">{c.description}</p>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[11px] text-slate-600">By: {c.assignedWorkerName || 'Technician'}</span>
                {(c.resolutionProofUrl || c.beforeProofUrl) && (
                  <button
                    onClick={() => setPhotoProofModal({
                      title: c.subject,
                      before: c.beforeProofUrl || c.imageUrl,
                      after: c.resolutionProofUrl,
                      notes: c.resolutionNotes,
                      workerName: c.assignedWorkerName || undefined,
                    })}
                    className="px-2.5 py-1 bg-blue-600 text-white text-[11px] font-bold rounded-lg flex items-center gap-1 cursor-pointer"
                  >
                    <Camera className="w-3 h-3" />
                    <span>Photo Proof</span>
                  </button>
                )}
              </div>
            </div>
          ))}

          {userBookings.filter((b) => b.status === 'Completed').map((b) => (
            <div key={b.requestId} className="bg-white/95 rounded-2xl border border-slate-200 p-5 space-y-3 shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-mono text-xs font-bold text-blue-700 tabular-nums">#{b.requestId}</span>
                <span className="text-[10px] font-bold bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded">Completed</span>
              </div>
              <h4 className="text-xs font-black text-slate-900">{b.serviceCategory}</h4>
              <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                {b.feedback ? (
                  <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                    <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                    <span>Rated {b.feedback.rating}/5</span>
                  </div>
                ) : (
                  <button
                    onClick={() => setFeedbackModalReq(b)}
                    className="px-2.5 py-1 bg-blue-600 text-white text-[11px] font-bold rounded-lg cursor-pointer"
                  >
                    Rate Specialist
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Photo Proof Modal */}
      {photoProofModal && (
        <div className="fixed inset-0 bg-slate-900/55 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 space-y-4 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-black text-slate-900">Resolution Photo Proof</h3>
              <button onClick={() => setPhotoProofModal(null)} className="text-slate-500 hover:text-slate-900 cursor-pointer p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {photoProofModal.before && (
                <img src={photoProofModal.before} alt="Before" className="w-full h-48 object-cover rounded-2xl border border-slate-200" />
              )}
              {photoProofModal.after && (
                <img src={photoProofModal.after} alt="After" className="w-full h-48 object-cover rounded-2xl border-2 border-emerald-500" />
              )}
            </div>
            <button
              onClick={() => setPhotoProofModal(null)}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {feedbackModalReq && (
        <div className="fixed inset-0 bg-slate-900/55 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-black text-slate-900">Rate Specialist</h3>
              <button onClick={() => setFeedbackModalReq(null)} className="text-slate-500 hover:text-slate-900 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="text-center space-y-2">
              <div className="text-sm font-black text-slate-900">{feedbackModalReq.assignedWorkerName}</div>
              <div className="flex items-center justify-center gap-2">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button key={star} type="button" onClick={() => setFeedbackRating(star)} className="p-1 cursor-pointer">
                    <Star className={`w-7 h-7 ${star <= feedbackRating ? 'text-amber-500 fill-current' : 'text-slate-300'}`} />
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {QUICK_FEEDBACK_TAGS.map((tag) => {
                const isSelected = feedbackTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => setFeedbackTags((prev) => (isSelected ? prev.filter((t) => t !== tag) : [...prev, tag]))}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer ${
                      isSelected ? 'bg-blue-50 border-blue-400 text-blue-800' : 'bg-slate-50 border-slate-200 text-slate-600'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>

            <textarea
              rows={2}
              value={feedbackComment}
              onChange={(e) => setFeedbackComment(e.target.value)}
              placeholder="Optional comment..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900"
            />

            <button
              type="button"
              disabled={feedbackSubmitting}
              onClick={handleSendFeedback}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-xl cursor-pointer"
            >
              {feedbackSubmitting ? 'Submitting...' : 'Submit Rating'}
            </button>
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
