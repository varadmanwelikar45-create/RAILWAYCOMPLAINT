import React, { useState, useEffect } from 'react';
import { Worker, ViewMode, WorkerServiceRequest, WorkerAvailabilityStatus, Complaint } from '../types';
import { getComplaintCategoryImage } from '../data/serviceVisuals';
import { MutualGoogleMap } from './MutualGoogleMap';
import {
  Briefcase,
  Clock,
  Check,
  MapPin,
  Phone,
  Star,
  Compass,
  ArrowRight,
  Play,
  ArrowLeft,
  Camera,
  ShieldCheck,
  Bell,
} from 'lucide-react';

interface WorkerDashboardProps {
  currentWorker: Worker;
  requests?: WorkerServiceRequest[];
  workerRequests?: WorkerServiceRequest[];
  complaints?: Complaint[];
  onAcceptRequest?: (requestId: string) => Promise<{ success: boolean; message: string }>;
  onRejectRequest?: (requestId: string, reason?: string) => Promise<{ success: boolean; message: string }> | any;
  onUpdateRequestStatus?: (
    requestId: string,
    status: WorkerServiceRequest['status'],
    notes?: string,
    proofData?: {
      beforePhotoUrl?: string;
      afterPhotoUrl?: string;
      resolutionProofUrl?: string;
      resolutionSummary?: string;
    }
  ) => Promise<{ success: boolean; message: string }> | any;
  onUpdateStatus?: (
    requestId: string,
    status: WorkerServiceRequest['status'],
    notes?: string,
    proofData?: any
  ) => Promise<{ success: boolean; message: string }> | any;
  onUpdateAvailability?: (availability: WorkerAvailabilityStatus) => Promise<any> | any;
  onNavigate: (view: ViewMode) => void;
  onRefreshData?: () => void;
  onWorkerLogout?: () => void;
  onBack?: () => void;
}

export const WorkerDashboard: React.FC<WorkerDashboardProps> = ({
  currentWorker,
  requests,
  workerRequests: workerRequestsProp,
  complaints = [],
  onAcceptRequest,
  onRejectRequest,
  onUpdateRequestStatus,
  onUpdateStatus,
  onUpdateAvailability,
  onRefreshData,
  onWorkerLogout,
  onBack,
}) => {
  const workerRequests = requests || workerRequestsProp || [];
  const statusUpdateFn = onUpdateRequestStatus || onUpdateStatus;
  const [activeTab, setActiveTab] = useState<'current-job' | 'incoming-requests' | 'complaints-feed' | 'history' | 'feedback'>('current-job');
  const [completionNotes, setCompletionNotes] = useState('');
  const [beforePhotoUrl, setBeforePhotoUrl] = useState<string>('');
  const [afterPhotoUrl, setAfterPhotoUrl] = useState<string>('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [rejectModalReq, setRejectModalReq] = useState<WorkerServiceRequest | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const activeJob = workerRequests.find(
    (r) =>
      r.assignedWorkerId === currentWorker.id &&
      ['Worker Assigned', 'On the Way', 'Arrived at Station', 'Service In Progress'].includes(r.status)
  );

  const incomingRequests = workerRequests.filter((r) => {
    if (r.assignedWorkerId === currentWorker.id && ['Requested', 'Awaiting Worker Confirmation', 'Finding Worker'].includes(r.status)) {
      return true;
    }
    const isUnassigned = !r.assignedWorkerId && ['Requested', 'Awaiting Worker Confirmation', 'Finding Worker'].includes(r.status);
    const stationMatches =
      r.stationCode === currentWorker.stationCode ||
      (Array.isArray(currentWorker.stationCodes) && currentWorker.stationCodes.includes(r.stationCode));
    const categoryMatches =
      !r.serviceCategory ||
      r.serviceCategory.toLowerCase().includes(currentWorker.skillCategory.toLowerCase()) ||
      currentWorker.skillCategory.toLowerCase().includes(r.serviceCategory.toLowerCase());
    return isUnassigned && stationMatches && categoryMatches;
  });

  // Live passenger complaints visible to worker across devices
  const liveComplaints = (complaints || []).filter((c) => c && c.status !== 'Resolved');

  const completedJobs = workerRequests.filter(
    (r) => r.assignedWorkerId === currentWorker.id && r.status === 'Completed'
  );

  const allReviews = workerRequests
    .filter((r) => r.assignedWorkerId === currentWorker.id && r.feedback)
    .map((r) => r.feedback!);

  const averageRating = allReviews.length > 0
    ? (allReviews.reduce((acc, curr) => acc + (curr.rating || 5), 0) / allReviews.length).toFixed(1)
    : (currentWorker.rating || 5.0).toFixed(1);

  useEffect(() => {
    const interval = setInterval(() => {
      onRefreshData?.();
    }, 5000);
    return () => clearInterval(interval);
  }, [onRefreshData]);

  useEffect(() => {
    if (!activeJob && activeTab === 'current-job' && incomingRequests.length > 0) {
      setActiveTab('incoming-requests');
    }
  }, [activeJob, incomingRequests.length, activeTab]);

  const handleToggleDuty = async () => {
    if (!onUpdateAvailability) return;
    const nextStatus = currentWorker.availability === 'Available' ? 'Unavailable' : 'Available';
    try {
      setActionLoading(true);
      await onUpdateAvailability(nextStatus);
    } finally {
      setActionLoading(false);
      onRefreshData?.();
    }
  };

  const handleAccept = async (requestId: string) => {
    if (!onAcceptRequest) return;
    try {
      setActionLoading(true);
      const res = await onAcceptRequest(requestId);
      if (res.success) {
        setActionNotice('Task accepted! Proceed to passenger coach.');
        setActiveTab('current-job');
      } else {
        setActionNotice(res.message);
      }
      setTimeout(() => setActionNotice(null), 4000);
    } finally {
      setActionLoading(false);
      onRefreshData?.();
    }
  };

  const handleReject = async (requestId: string) => {
    if (!onRejectRequest) return;
    try {
      setActionLoading(true);
      const res = await onRejectRequest(requestId, rejectReason || 'Worker unavailable');
      if (res.success) {
        setActionNotice('Request declined.');
        setRejectModalReq(null);
        setRejectReason('');
      } else {
        setActionNotice(res.message);
      }
      setTimeout(() => setActionNotice(null), 4000);
    } finally {
      setActionLoading(false);
      onRefreshData?.();
    }
  };

  const handleProgress = async (nextStatus: WorkerServiceRequest['status']) => {
    if (!activeJob || !statusUpdateFn) return;
    try {
      setActionLoading(true);
      const proofPayload = nextStatus === 'Completed' ? {
        beforePhotoUrl: beforePhotoUrl || activeJob.beforePhotoUrl,
        afterPhotoUrl: afterPhotoUrl || activeJob.afterPhotoUrl,
        resolutionProofUrl: afterPhotoUrl || beforePhotoUrl,
        resolutionSummary: completionNotes,
      } : undefined;

      const res = await statusUpdateFn(activeJob.requestId, nextStatus, completionNotes, proofPayload);
      if (res?.success) {
        setActionNotice(`Status updated to: ${nextStatus}`);
        if (nextStatus === 'Completed') {
          setCompletionNotes('');
          setBeforePhotoUrl('');
          setAfterPhotoUrl('');
          setActiveTab('history');
        }
      }
      setTimeout(() => setActionNotice(null), 4000);
    } finally {
      setActionLoading(false);
      onRefreshData?.();
    }
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>, type: 'before' | 'after') => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          if (type === 'before') setBeforePhotoUrl(reader.result);
          else setAfterPhotoUrl(reader.result);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const isVerified = currentWorker.verificationStatus === 'Verified';
  const workerPhoto = currentWorker.verificationPhoto || currentWorker.profileImage;

  return (
    <div className="space-y-6 py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Top Header */}
      <div className="bg-white/95 rounded-3xl border border-slate-200 shadow-xs p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          {workerPhoto && (
            <img
              src={workerPhoto}
              alt={currentWorker.fullName}
              className="w-14 h-14 rounded-2xl object-cover border-2 border-blue-200 shrink-0"
            />
          )}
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
              <span className="text-[10px] font-black text-blue-700 uppercase tracking-wider">
                GIG WORKER PORTAL
              </span>
              <span className="text-xs text-slate-500 font-mono tabular-nums">
                · {currentWorker.workerId}
              </span>
            </div>

            <h1 className="text-2xl font-black text-slate-900 tracking-tight">
              {currentWorker.fullName}
            </h1>

            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
              <span className="font-semibold text-blue-700">{currentWorker.skillCategory}</span>
              <span>·</span>
              <span>Station: <strong className="text-slate-900">{currentWorker.stationName} ({currentWorker.stationCode})</strong></span>
              <span>·</span>
              <span className={`font-bold ${isVerified ? 'text-emerald-600' : 'text-amber-600'}`}>
                {currentWorker.verificationStatus}
              </span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 px-3 py-1.5 rounded-xl">
            <span className="text-xs font-bold text-slate-600">Duty:</span>
            <button
              onClick={handleToggleDuty}
              disabled={actionLoading}
              className={`px-3 py-1 text-xs font-black rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                currentWorker.availability === 'Available'
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-200 text-slate-700'
              }`}
            >
              <span>{currentWorker.availability}</span>
            </button>
          </div>

          {onWorkerLogout && (
            <button
              onClick={onWorkerLogout}
              className="px-3.5 py-2 border border-slate-200 bg-white hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300 text-xs font-bold text-slate-700 rounded-xl transition cursor-pointer"
            >
              Sign Out
            </button>
          )}
        </div>
      </div>

      {actionNotice && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-xs flex items-center justify-between font-bold">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{actionNotice}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="text-slate-500 hover:text-slate-900 cursor-pointer">
            &times;
          </button>
        </div>
      )}

      {/* Officer Dispatch Assignment Alert */}
      {activeJob && activeJob.status === 'Worker Assigned' && (
        <div className="p-4 bg-orange-50 border-2 border-orange-300 text-slate-900 rounded-2xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-600 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="font-black text-sm text-slate-900">
                Work Order Assigned by Railway Officer
              </div>
              <p className="text-xs text-slate-700 mt-0.5">
                Dispatched to <strong>Train {activeJob.trainNumber} (Coach {activeJob.coachNumber || 'B3'}, Berth {activeJob.seatNumber || '24'})</strong>.
              </p>
            </div>
          </div>
          <button
            onClick={() => handleProgress('On the Way')}
            className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-black rounded-xl transition flex items-center gap-2 cursor-pointer shrink-0"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>Acknowledge &amp; Start Walking</span>
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white/95 p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block">Assigned Station</span>
          <div className="text-xl font-black text-blue-700 mt-1 font-mono tabular-nums">
            {currentWorker.stationCode}
          </div>
          <span className="text-[11px] text-slate-600 truncate block mt-0.5">{currentWorker.stationName}</span>
        </div>

        <div className="bg-white/95 p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block">Live Grievances</span>
          <div className="text-xl font-black text-orange-600 mt-1 font-mono tabular-nums">
            {liveComplaints.length}
          </div>
          <span className="text-[11px] text-slate-600 block mt-0.5">Active Passenger Issues</span>
        </div>

        <div className="bg-white/95 p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block">Completed Jobs</span>
          <div className="text-xl font-black text-emerald-600 mt-1 font-mono tabular-nums">
            {completedJobs.length}
          </div>
          <span className="text-[11px] text-slate-600 block mt-0.5">Verified Tasks</span>
        </div>

        <div className="bg-white/95 p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block">Rating</span>
          <div className="text-xl font-black text-slate-900 mt-1 font-mono tabular-nums flex items-center gap-1">
            <Star className="w-5 h-5 text-amber-500 fill-current" />
            <span>{averageRating}</span>
          </div>
          <span className="text-[11px] text-slate-600 block mt-0.5 tabular-nums">{allReviews.length} Reviews</span>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 text-xs font-bold">
        <button
          onClick={() => setActiveTab('current-job')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            activeTab === 'current-job'
              ? 'bg-blue-600 text-white'
              : 'bg-white/80 text-slate-700 hover:bg-white border border-slate-200'
          }`}
        >
          <Compass className="w-3.5 h-3.5" />
          <span>Active Task {activeJob ? '(1)' : '(0)'}</span>
        </button>

        <button
          onClick={() => setActiveTab('complaints-feed')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            activeTab === 'complaints-feed'
              ? 'bg-orange-600 text-white'
              : 'bg-white/80 text-slate-700 hover:bg-white border border-slate-200'
          }`}
        >
          <Bell className="w-3.5 h-3.5" />
          <span>Live Passenger Complaints ({liveComplaints.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('incoming-requests')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            activeTab === 'incoming-requests'
              ? 'bg-teal-600 text-white'
              : 'bg-white/80 text-slate-700 hover:bg-white border border-slate-200'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Bookings ({incomingRequests.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            activeTab === 'history'
              ? 'bg-blue-600 text-white'
              : 'bg-white/80 text-slate-700 hover:bg-white border border-slate-200'
          }`}
        >
          <Check className="w-3.5 h-3.5" />
          <span>History ({completedJobs.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('feedback')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            activeTab === 'feedback'
              ? 'bg-blue-600 text-white'
              : 'bg-white/80 text-slate-700 hover:bg-white border border-slate-200'
          }`}
        >
          <Star className="w-3.5 h-3.5" />
          <span>Reviews ({allReviews.length})</span>
        </button>
      </div>

      {/* TAB 1: ACTIVE CURRENT JOB */}
      {activeTab === 'current-job' && (
        <div className="space-y-4">
          {activeJob ? (
            <div className="bg-white/95 rounded-3xl border border-slate-200 shadow-xs p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-200">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-blue-700 tabular-nums">
                      #{activeJob.requestId}
                    </span>
                    <span className="text-xs font-bold text-slate-600 uppercase tracking-wider">
                      · {activeJob.serviceCategory}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900">
                    Train {activeJob.trainNumber} · Coach {activeJob.coachNumber || 'B3'} · Berth {activeJob.seatNumber || '24'}
                  </h2>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Station: <strong className="text-slate-900">{activeJob.stationName} ({activeJob.stationCode})</strong>
                  </p>
                </div>

                <div className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-800 border border-blue-200 text-xs font-black uppercase">
                  Stage: {activeJob.status}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-2xl border border-slate-200 text-xs">
                <div>
                  <h4 className="font-bold text-slate-900 uppercase tracking-wider mb-1.5">
                    Passenger Contact
                  </h4>
                  <div className="space-y-1 text-slate-600">
                    <p>Name: <strong className="text-slate-900">{activeJob.passengerName}</strong></p>
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-blue-600" />
                      <a href={`tel:${activeJob.passengerMobile}`} className="font-bold text-blue-700 hover:underline">
                        {activeJob.passengerMobile}
                      </a>
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-900 uppercase tracking-wider mb-1.5">
                    Issue Details
                  </h4>
                  <p className="text-slate-800 leading-relaxed bg-white p-2.5 rounded-xl border border-slate-200">
                    "{activeJob.description}"
                  </p>
                </div>
              </div>

              {/* Mutual Google Maps */}
              <MutualGoogleMap
                userRole="worker"
                requestId={activeJob.requestId}
                trainNumber={activeJob.trainNumber}
                coachNumber={activeJob.coachNumber || 'B3'}
                seatNumber={activeJob.seatNumber || 'Berth 24'}
                stationName={activeJob.stationName || currentWorker.stationName}
                stationCode={activeJob.stationCode || currentWorker.stationCode}
                passengerName={activeJob.passengerName}
                workerName={currentWorker.fullName}
                workerSkill={currentWorker.skillCategory}
                workerStatusText={activeJob.status}
                passengerLocation={activeJob.passengerLocation}
                workerLocation={activeJob.workerLocation}
              />

              {/* Progress Controls */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                  Update Service Stage
                </h4>

                <div className="flex flex-wrap items-center gap-2.5">
                  {activeJob.status === 'Worker Assigned' && (
                    <button
                      disabled={actionLoading}
                      onClick={() => handleProgress('On the Way')}
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 cursor-pointer"
                    >
                      <ArrowRight className="w-3.5 h-3.5" />
                      <span>On the Way to Coach</span>
                    </button>
                  )}

                  {activeJob.status === 'On the Way' && (
                    <button
                      disabled={actionLoading}
                      onClick={() => handleProgress('Arrived at Station')}
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Reached Coach Door</span>
                    </button>
                  )}

                  {activeJob.status === 'Arrived at Station' && (
                    <button
                      disabled={actionLoading}
                      onClick={() => handleProgress('Service In Progress')}
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Start Service</span>
                    </button>
                  )}

                  {activeJob.status === 'Service In Progress' && (
                    <div className="w-full space-y-4 pt-2">
                      <div className="p-4 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                        <div className="flex items-center gap-2">
                          <Camera className="w-4 h-4 text-blue-600" />
                          <span className="text-xs font-black text-slate-900">
                            Upload Before &amp; After Resolution Proof
                          </span>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-slate-700 block">
                              1. Before Photo (Optional)
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handlePhotoUpload(e, 'before')}
                              className="text-xs text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-slate-300 file:text-[11px] file:font-bold file:bg-white file:text-slate-800 cursor-pointer"
                            />
                            {beforePhotoUrl && (
                              <img src={beforePhotoUrl} alt="Before" className="h-20 w-32 object-cover rounded-lg border border-slate-300 mt-1" />
                            )}
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-emerald-700 block">
                              2. After Photo (Resolution Proof)
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handlePhotoUpload(e, 'after')}
                              className="text-xs text-slate-600 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border file:border-blue-300 file:text-[11px] file:font-bold file:bg-blue-50 file:text-blue-700 cursor-pointer"
                            />
                            {afterPhotoUrl && (
                              <img src={afterPhotoUrl} alt="After" className="h-20 w-32 object-cover rounded-lg border-2 border-emerald-500 mt-1" />
                            )}
                          </div>
                        </div>

                        <div>
                          <label htmlFor="worker-completion-notes" className="block text-xs font-bold text-slate-700 mb-1">
                            Resolution Summary
                          </label>
                          <textarea
                            id="worker-completion-notes"
                            rows={2}
                            value={completionNotes}
                            onChange={(e) => setCompletionNotes(e.target.value)}
                            placeholder="Describe action taken..."
                            className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900"
                          />
                        </div>
                      </div>

                      <button
                        disabled={actionLoading}
                        onClick={() => handleProgress('Completed')}
                        className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl transition flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
                      >
                        <Check className="w-4 h-4" />
                        <span>Complete Service Job</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white/95 rounded-3xl border border-slate-200 shadow-xs p-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 flex items-center justify-center mx-auto mb-3">
                <Briefcase className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-slate-900">No Active Job Assigned Yet</h3>
              <p className="text-xs text-slate-600 max-w-md mx-auto mt-1 mb-4">
                Live passenger complaints and officer work dispatches appear automatically across devices.
              </p>
              <button
                onClick={() => setActiveTab('complaints-feed')}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl cursor-pointer transition"
              >
                View Live Complaints ({liveComplaints.length})
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB: LIVE PASSENGER COMPLAINTS BROADCAST (MULTI-DEVICE) */}
      {activeTab === 'complaints-feed' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white/90 p-3.5 rounded-2xl border border-slate-200">
            <h3 className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Live Passenger Grievances Across Network
            </h3>
            <span className="text-[11px] font-bold text-orange-700 bg-orange-50 px-2.5 py-1 rounded-lg border border-orange-200 tabular-nums">
              {liveComplaints.length} Active
            </span>
          </div>

          {liveComplaints.length === 0 ? (
            <div className="bg-white/95 rounded-3xl border border-slate-200 p-10 text-center">
              <Check className="w-8 h-8 text-emerald-600 mx-auto mb-2" />
              <h4 className="font-bold text-sm text-slate-900">No Active Passenger Grievances</h4>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {liveComplaints.map((c) => {
                const isAssignedToMe = c.assignedWorkerId === currentWorker.id;
                const catImg = getComplaintCategoryImage(c.category);

                return (
                  <div
                    key={c.complaintId}
                    className={`bg-white/95 rounded-2xl border p-4 space-y-3 shadow-xs transition ${
                      isAssignedToMe ? 'border-emerald-400 ring-1 ring-emerald-200' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <img
                        src={c.imageUrl || catImg}
                        alt={c.category}
                        className="w-16 h-16 rounded-xl object-cover border border-slate-200 shrink-0"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-xs font-bold text-orange-600 tabular-nums">
                            #{c.complaintId}
                          </span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              isAssignedToMe
                                ? 'bg-emerald-100 text-emerald-800'
                                : c.assignedWorkerName
                                ? 'bg-blue-100 text-blue-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {isAssignedToMe
                              ? 'Assigned to You'
                              : c.assignedWorkerName
                              ? `Assigned: ${c.assignedWorkerName}`
                              : 'Awaiting Officer Dispatch'}
                          </span>
                        </div>
                        <h4 className="text-sm font-black text-slate-900 truncate mt-0.5">
                          {c.subject}
                        </h4>
                        <div className="text-[11px] text-slate-600">
                          Train <strong className="text-slate-900">{c.trainNumber}</strong>
                          {c.location ? ` · ${c.location}` : ''} · {c.category}
                        </div>
                      </div>
                    </div>

                    <p className="text-xs text-slate-700 bg-slate-50 p-2.5 rounded-xl border border-slate-200">
                      "{c.description}"
                    </p>

                    <div className="flex items-center justify-between text-[11px] text-slate-600 pt-1">
                      <span>Passenger: <strong className="text-slate-900">{c.passengerName}</strong></span>
                      <span className="font-semibold text-blue-700">{c.severity || 'Medium'} Priority</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INCOMING STATION REQUESTS */}
      {activeTab === 'incoming-requests' && (
        <div className="space-y-4">
          {incomingRequests.length === 0 ? (
            <div className="bg-white/95 rounded-3xl border border-slate-200 p-10 text-center">
              <Clock className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <h4 className="font-bold text-sm text-slate-900">No Pending Booking Requests</h4>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {incomingRequests.map((req) => (
                <div
                  key={req.requestId}
                  className="bg-white/95 rounded-2xl border border-slate-200 p-5 space-y-3 hover:border-blue-400 transition shadow-xs"
                >
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2.5">
                    <span className="font-mono text-xs font-bold text-blue-700 tabular-nums">
                      #{req.requestId}
                    </span>
                    <span className="text-[10px] font-bold bg-blue-50 text-blue-800 border border-blue-200 px-2 py-0.5 rounded">
                      {req.serviceCategory}
                    </span>
                  </div>

                  <div className="text-xs space-y-1 text-slate-600">
                    <div>Train: <strong className="text-slate-900">{req.trainNumber}</strong> · Coach: <strong className="text-slate-900">{req.coachNumber || 'B3'}</strong></div>
                    <div>Passenger: <strong className="text-slate-900">{req.passengerName}</strong></div>
                    <p className="text-slate-800 italic pt-1">"{req.description}"</p>
                  </div>

                  <div className="pt-2 border-t border-slate-200 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setRejectModalReq(req)}
                      className="px-3 py-1.5 border border-rose-300 text-rose-700 hover:bg-rose-50 text-xs font-bold rounded-lg cursor-pointer transition"
                    >
                      Decline
                    </button>
                    <button
                      onClick={() => handleAccept(req.requestId)}
                      className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-lg cursor-pointer transition"
                    >
                      Accept Task &rarr;
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: SERVICE HISTORY */}
      {activeTab === 'history' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {completedJobs.map((b) => (
            <div key={b.requestId} className="bg-white/95 rounded-2xl border border-slate-200 p-4 space-y-2 text-xs shadow-xs">
              <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                <span className="font-mono font-bold text-blue-700 tabular-nums">#{b.requestId}</span>
                <span className="text-[10px] bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded font-bold">
                  Completed
                </span>
              </div>
              <div className="text-slate-700">Train: <strong className="text-slate-900">{b.trainNumber}</strong> · Coach: <strong className="text-slate-900">{b.coachNumber || 'B3'}</strong></div>
              <p className="text-slate-600">"{b.description}"</p>
              {b.resolutionSummary && (
                <div className="p-2 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-700">
                  <strong className="text-slate-900">Action:</strong> {b.resolutionSummary}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: REVIEWS */}
      {activeTab === 'feedback' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {allReviews.map((r, i) => (
            <div key={i} className="bg-white/95 p-4 rounded-2xl border border-slate-200 space-y-2 text-xs shadow-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">{r.passengerName}</span>
                <div className="flex items-center text-amber-500">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span className="font-bold ml-1 tabular-nums">{r.rating}/5</span>
                </div>
              </div>
              {r.comment && <p className="text-slate-600">"{r.comment}"</p>}
            </div>
          ))}
        </div>
      )}

      {/* Decline Modal */}
      {rejectModalReq && (
        <div className="fixed inset-0 bg-slate-900/55 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-200 shadow-xl">
            <h3 className="text-base font-black text-slate-900">Decline Assignment</h3>
            <input
              type="text"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Reason for declining..."
              className="w-full px-3 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setRejectModalReq(null)}
                className="flex-1 py-2 text-xs font-bold border border-slate-300 text-slate-700 hover:bg-slate-50 rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReject(rejectModalReq.requestId)}
                className="flex-1 py-2 text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white rounded-xl cursor-pointer"
              >
                Confirm Decline
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
