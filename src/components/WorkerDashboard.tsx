import React, { useState, useEffect } from 'react';
import { Worker, ViewMode, WorkerServiceRequest, WorkerAvailabilityStatus } from '../types';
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
  ShieldCheck
} from 'lucide-react';

interface WorkerDashboardProps {
  currentWorker: Worker;
  requests?: WorkerServiceRequest[];
  workerRequests?: WorkerServiceRequest[];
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
  const [activeTab, setActiveTab] = useState<'current-job' | 'incoming-requests' | 'history' | 'feedback'>('current-job');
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
        setActionNotice(`Request declined.`);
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

  return (
    <div className="space-y-6 py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      
      {/* Top Header */}
      <div className="bg-[#111114] rounded-3xl border border-zinc-800 p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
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
            <span className="text-[10px] font-black text-blue-400 uppercase tracking-wider">
              VYOM RATH GIG WORKER
            </span>
            <span className="text-xs text-zinc-400 font-mono tabular-nums">
              · ID: {currentWorker.workerId}
            </span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            {currentWorker.fullName}
          </h1>

          <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
            <span className="font-semibold text-blue-400">{currentWorker.skillCategory}</span>
            <span>·</span>
            <span>Platform: <strong className="text-zinc-100">{currentWorker.stationName} ({currentWorker.stationCode})</strong></span>
            <span>·</span>
            <span className={`font-bold ${isVerified ? 'text-emerald-400' : 'text-amber-400'}`}>
              {currentWorker.verificationStatus}
            </span>
          </div>
        </div>

        {/* Status Switcher & Logout */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <div className="flex items-center gap-2 bg-[#18181D] border border-zinc-800 px-3 py-1.5 rounded-xl">
            <span className="text-xs font-bold text-zinc-400">Duty:</span>
            <button
              onClick={handleToggleDuty}
              disabled={actionLoading}
              className={`px-3 py-1 text-xs font-black rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                currentWorker.availability === 'Available'
                  ? 'bg-blue-600 text-white'
                  : 'bg-zinc-800 text-zinc-300'
              }`}
            >
              <span className={`w-2 h-2 rounded-full ${currentWorker.availability === 'Available' ? 'bg-emerald-400' : 'bg-zinc-500'}`}></span>
              <span>{currentWorker.availability}</span>
            </button>
          </div>

          {onWorkerLogout && (
            <button
              onClick={onWorkerLogout}
              className="px-3.5 py-2 border border-zinc-800 bg-[#18181D] hover:bg-red-950/50 hover:text-red-300 hover:border-red-700/60 text-xs font-bold text-zinc-300 rounded-xl transition cursor-pointer"
            >
              Sign Out
            </button>
          )}
        </div>
      </div>

      {actionNotice && (
        <div className="p-3.5 bg-[#111114] border border-emerald-700/60 text-emerald-300 rounded-xl text-xs flex items-center justify-between font-medium">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{actionNotice}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="text-zinc-400 hover:text-white cursor-pointer">
            &times;
          </button>
        </div>
      )}

      {/* Immediate Officer Work Order Alert */}
      {activeJob && activeJob.status === 'Worker Assigned' && (
        <div className="p-4 bg-[#1A080A] border border-red-700/70 text-red-100 rounded-2xl text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-red-600 text-white flex items-center justify-center shrink-0">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <div className="font-black text-sm text-white">
                Work Order Assigned by Railway Divisional Officer
              </div>
              <p className="text-xs text-red-200/80 mt-0.5">
                Officer Control Room has dispatched you to <strong className="text-white">Train {activeJob.trainNumber} (Coach {activeJob.coachNumber || 'B3'}, Berth {activeJob.seatNumber || '24'})</strong>. Please proceed to coach immediately.
              </p>
            </div>
          </div>
          <button
            onClick={() => handleProgress('On the Way')}
            className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-black rounded-xl transition flex items-center gap-2 cursor-pointer shrink-0"
          >
            <ArrowRight className="w-3.5 h-3.5" />
            <span>Acknowledge &amp; Start Walking</span>
          </button>
        </div>
      )}

      {/* Metrics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#111114] p-4 rounded-2xl border border-zinc-800">
          <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold block">Assigned Station</span>
          <div className="text-xl font-black text-blue-400 mt-1 font-mono tabular-nums">
            {currentWorker.stationCode}
          </div>
          <span className="text-[11px] text-zinc-400 truncate block mt-0.5">
            {currentWorker.stationName}
          </span>
        </div>

        <div className="bg-[#111114] p-4 rounded-2xl border border-zinc-800">
          <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold block">Pending Calls</span>
          <div className="text-xl font-black text-red-400 mt-1 font-mono tabular-nums">
            {incomingRequests.length}
          </div>
          <span className="text-[11px] text-zinc-400 block mt-0.5">
            Awaiting Confirmation
          </span>
        </div>

        <div className="bg-[#111114] p-4 rounded-2xl border border-zinc-800">
          <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold block">Completed Jobs</span>
          <div className="text-xl font-black text-emerald-400 mt-1 font-mono tabular-nums">
            {completedJobs.length}
          </div>
          <span className="text-[11px] text-zinc-400 block mt-0.5">
            Verified Resolution
          </span>
        </div>

        <div className="bg-[#111114] p-4 rounded-2xl border border-zinc-800">
          <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold block">Passenger Rating</span>
          <div className="text-xl font-black text-white mt-1 font-mono tabular-nums flex items-center gap-1">
            <Star className="w-5 h-5 text-amber-400 fill-current" />
            <span>{averageRating}</span>
          </div>
          <span className="text-[11px] text-zinc-400 block mt-0.5 tabular-nums">
            {allReviews.length} Reviews
          </span>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 pb-2 text-xs font-bold">
        <button
          onClick={() => setActiveTab('current-job')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            activeTab === 'current-job'
              ? 'bg-blue-600 text-white'
              : 'text-zinc-400 hover:bg-[#18181D] hover:text-zinc-100'
          }`}
        >
          <Compass className={`w-3.5 h-3.5 ${activeTab === 'current-job' ? 'text-white' : 'text-blue-400'}`} />
          <span>Active Assignment {activeJob ? '(1)' : '(0)'}</span>
        </button>

        <button
          onClick={() => setActiveTab('incoming-requests')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            activeTab === 'incoming-requests'
              ? 'bg-red-600 text-white'
              : 'text-zinc-400 hover:bg-[#18181D] hover:text-zinc-100'
          }`}
        >
          <Clock className={`w-3.5 h-3.5 ${activeTab === 'incoming-requests' ? 'text-white' : 'text-red-500'}`} />
          <span>Incoming Requests ({incomingRequests.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            activeTab === 'history'
              ? 'bg-blue-600 text-white'
              : 'text-zinc-400 hover:bg-[#18181D] hover:text-zinc-100'
          }`}
        >
          <Check className={`w-3.5 h-3.5 ${activeTab === 'history' ? 'text-white' : 'text-blue-400'}`} />
          <span>Service History ({completedJobs.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('feedback')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            activeTab === 'feedback'
              ? 'bg-blue-600 text-white'
              : 'text-zinc-400 hover:bg-[#18181D] hover:text-zinc-100'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${activeTab === 'feedback' ? 'text-white' : 'text-amber-400'}`} />
          <span>Reviews ({allReviews.length})</span>
        </button>
      </div>

      {/* TAB 1: ACTIVE CURRENT JOB */}
      {activeTab === 'current-job' && (
        <div className="space-y-4">
          {activeJob ? (
            <div className="bg-[#111114] rounded-3xl border border-zinc-800 p-6 space-y-5">
              
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-zinc-800">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-blue-400 tabular-nums">
                      #{activeJob.requestId}
                    </span>
                    <span className="text-xs font-bold text-zinc-300 uppercase tracking-wider">
                      · {activeJob.serviceCategory}
                    </span>
                  </div>
                  <h2 className="text-xl sm:text-2xl font-black text-white">
                    Train {activeJob.trainNumber} · Coach {activeJob.coachNumber || 'B3'} · Berth {activeJob.seatNumber || '24'}
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Halt Station: <strong className="text-zinc-100">{activeJob.stationName} ({activeJob.stationCode})</strong>
                  </p>
                </div>

                <div className="px-3 py-1.5 rounded-xl bg-blue-950/60 text-blue-300 border border-blue-700/60 text-xs font-black uppercase">
                  Stage: {activeJob.status}
                </div>
              </div>

              {/* Passenger & Problem Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-[#18181D] p-4 rounded-2xl border border-zinc-800 text-xs">
                <div>
                  <h4 className="font-bold text-white uppercase tracking-wider mb-1.5">
                    Passenger Contact
                  </h4>
                  <div className="space-y-1 text-zinc-400">
                    <p>Name: <strong className="text-white">{activeJob.passengerName}</strong></p>
                    <p className="flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-blue-400" />
                      <a href={`tel:${activeJob.passengerMobile}`} className="font-bold text-blue-400 hover:underline">
                        {activeJob.passengerMobile}
                      </a>
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-white uppercase tracking-wider mb-1.5">
                    Issue Details
                  </h4>
                  <p className="text-zinc-200 leading-relaxed bg-[#111114] p-2.5 rounded-xl border border-zinc-800">
                    "{activeJob.description}"
                  </p>
                </div>
              </div>

              {/* Coach Guide */}
              <div className="p-3 bg-[#18181D] rounded-xl border border-zinc-800 space-y-1.5">
                <span className="text-[10px] font-bold text-zinc-400 block uppercase">
                  Train Coach Layout Beacon (Proceed to highlighted coach):
                </span>
                <div className="flex items-center gap-1 overflow-x-auto py-1">
                  {['ENG', 'H1', 'A1', 'A2', 'B1', 'B2', 'B3', 'B4', 'S1', 'S2'].map((c) => {
                    const isTarget = c === 'B3' || activeJob.coachNumber?.includes(c);
                    return (
                      <div
                        key={c}
                        className={`px-2.5 py-1 rounded text-center font-mono text-[10px] shrink-0 font-bold ${
                          isTarget
                            ? 'bg-blue-600 text-white ring-2 ring-blue-400/50 font-black'
                            : 'bg-[#111114] text-zinc-400 border border-zinc-800'
                        }`}
                      >
                        {c}
                        {isTarget && ' 🎯'}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Mutual Google Maps Real-Time Navigation View */}
              <div className="pt-2">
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
              </div>

              {/* Progress Flow & Evidence Upload */}
              <div className="space-y-3 pt-2">
                <h4 className="text-xs font-bold text-white uppercase tracking-wider">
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
                      <span>Mark: On the Way to Coach</span>
                    </button>
                  )}

                  {activeJob.status === 'On the Way' && (
                    <button
                      disabled={actionLoading}
                      onClick={() => handleProgress('Arrived at Station')}
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 cursor-pointer"
                    >
                      <MapPin className="w-3.5 h-3.5" />
                      <span>Mark: Reached Passenger Coach Door</span>
                    </button>
                  )}

                  {activeJob.status === 'Arrived at Station' && (
                    <button
                      disabled={actionLoading}
                      onClick={() => handleProgress('Service In Progress')}
                      className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition flex items-center gap-2 cursor-pointer"
                    >
                      <Play className="w-3.5 h-3.5" />
                      <span>Mark: Commencing Passenger Assistance</span>
                    </button>
                  )}

                  {/* Resolution & Photo Proof Section */}
                  {activeJob.status === 'Service In Progress' && (
                    <div className="w-full space-y-4 pt-2">
                      <div className="p-4 bg-[#18181D] border border-zinc-800 rounded-2xl space-y-3">
                        <div className="flex items-center gap-2">
                          <Camera className="w-4 h-4 text-blue-400" />
                          <span className="text-xs font-black text-white">
                            CAG Quality Audit: Before &amp; After Photo Proof
                          </span>
                        </div>
                        <p className="text-[11px] text-zinc-400">
                          Upload proof of completed repair/cleaning before closing the job. This directly satisfies railway audit accountability.
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {/* Before Photo */}
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-zinc-300 block">
                              1. Before Photo (Optional)
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handlePhotoUpload(e, 'before')}
                              className="text-xs text-zinc-400 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-[#111114] file:text-zinc-200 hover:file:bg-zinc-800 cursor-pointer"
                            />
                            {beforePhotoUrl && (
                              <img src={beforePhotoUrl} alt="Before" className="h-20 w-32 object-cover rounded-lg border border-zinc-700 mt-1" />
                            )}
                          </div>

                          {/* After Photo */}
                          <div className="space-y-1">
                            <label className="text-[11px] font-bold text-emerald-400 block">
                              2. After Photo (Resolution Proof)
                            </label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => handlePhotoUpload(e, 'after')}
                              className="text-xs text-zinc-400 file:mr-2 file:py-1 file:px-2.5 file:rounded-lg file:border-0 file:text-[11px] file:font-bold file:bg-blue-950/60 file:text-blue-300 hover:file:bg-blue-900/50 cursor-pointer"
                            />
                            {afterPhotoUrl && (
                              <img src={afterPhotoUrl} alt="After" className="h-20 w-32 object-cover rounded-lg border-2 border-emerald-500 mt-1" />
                            )}
                          </div>
                        </div>

                        <div>
                          <label htmlFor="worker-completion-notes" className="block text-xs font-bold text-zinc-300 mb-1">
                            Resolution Action Taken
                          </label>
                          <textarea
                            id="worker-completion-notes"
                            rows={2}
                            value={completionNotes}
                            onChange={(e) => setCompletionNotes(e.target.value)}
                            placeholder="e.g. Cleaned berth washroom basin / Replaced MCB socket / Sealed pantry packet."
                            className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-700 bg-[#111114] focus:outline-none focus:ring-2 focus:ring-blue-600 text-zinc-100 placeholder:text-zinc-500"
                          />
                        </div>
                      </div>

                      <button
                        disabled={actionLoading}
                        onClick={() => handleProgress('Completed')}
                        className="px-6 py-3 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl transition flex items-center justify-center gap-2 cursor-pointer w-full sm:w-auto"
                      >
                        <Check className="w-4 h-4" />
                        <span>Complete Service Job &amp; Submit Proof</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

            </div>
          ) : (
            <div className="bg-[#111114] rounded-3xl border border-zinc-800 p-10 text-center">
              <div className="w-12 h-12 rounded-2xl bg-blue-950/60 border border-blue-700/50 text-blue-400 flex items-center justify-center mx-auto mb-3">
                <Briefcase className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white">No Active Job In Progress</h3>
              <p className="text-xs text-zinc-400 max-w-md mx-auto mt-1 mb-4">
                You are currently free on platform at {currentWorker.stationName}. Check "Incoming Requests" to accept passenger calls.
              </p>
              <button
                onClick={() => setActiveTab('incoming-requests')}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer transition"
              >
                View Incoming Requests ({incomingRequests.length})
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: INCOMING STATION REQUESTS */}
      {activeTab === 'incoming-requests' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Pending Calls at {currentWorker.stationName} ({currentWorker.stationCode})
            </h3>
            <span className="text-xs text-zinc-400">
              Category: <strong className="text-blue-400">{currentWorker.skillCategory}</strong>
            </span>
          </div>

          {incomingRequests.length === 0 ? (
            <div className="bg-[#111114] rounded-3xl border border-zinc-800 p-10 text-center">
              <Clock className="w-8 h-8 text-zinc-500 mx-auto mb-2" />
              <h4 className="font-bold text-sm text-white">No Pending Calls</h4>
              <p className="text-xs text-zinc-400 max-w-md mx-auto mt-1">
                New passenger calls at {currentWorker.stationName} will appear here live.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {incomingRequests.map((req) => (
                <div
                  key={req.requestId}
                  className="bg-[#111114] rounded-2xl border border-zinc-800 p-5 space-y-3 hover:border-blue-500/60 transition"
                >
                  <div className="flex items-center justify-between border-b border-zinc-800 pb-2.5">
                    <span className="font-mono text-xs font-bold text-blue-400 tabular-nums">
                      #{req.requestId}
                    </span>
                    <span className="text-[10px] font-bold bg-[#18181D] text-zinc-200 border border-zinc-700 px-2 py-0.5 rounded">
                      {req.serviceCategory}
                    </span>
                  </div>

                  <div className="text-xs space-y-1 text-zinc-400">
                    <div>Train: <strong className="text-white">{req.trainNumber}</strong> · Coach: <strong className="text-white">{req.coachNumber || 'B3'}</strong></div>
                    <div>Passenger: <strong className="text-white">{req.passengerName}</strong></div>
                    <p className="text-zinc-300 italic pt-1">"{req.description}"</p>
                  </div>

                  <div className="pt-2 border-t border-zinc-800 flex items-center justify-between gap-2">
                    <button
                      onClick={() => setRejectModalReq(req)}
                      className="px-3 py-1.5 border border-zinc-700 text-red-400 hover:bg-red-950/50 text-xs font-bold rounded-lg cursor-pointer transition"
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
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {completedJobs.map((b) => (
              <div key={b.requestId} className="bg-[#111114] rounded-2xl border border-zinc-800 p-4 space-y-2 text-xs">
                <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                  <span className="font-mono font-bold text-blue-400 tabular-nums">#{b.requestId}</span>
                  <span className="text-[10px] bg-emerald-950/60 text-emerald-300 border border-emerald-800/60 px-2 py-0.5 rounded font-bold">
                    Completed
                  </span>
                </div>
                <div className="text-zinc-300">Train: <strong className="text-white">{b.trainNumber}</strong> · Coach: <strong className="text-white">{b.coachNumber || 'B3'}</strong></div>
                <p className="text-zinc-400">"{b.description}"</p>
                {b.resolutionSummary && (
                  <div className="p-2 bg-[#18181D] rounded-lg border border-zinc-800 text-[11px] text-zinc-300">
                    <strong className="text-white">Action:</strong> {b.resolutionSummary}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: REVIEWS */}
      {activeTab === 'feedback' && (
        <div className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {allReviews.map((r, i) => (
              <div key={i} className="bg-[#111114] p-4 rounded-2xl border border-zinc-800 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">{r.passengerName}</span>
                  <div className="flex items-center text-amber-400">
                    <Star className="w-3.5 h-3.5 fill-current" />
                    <span className="font-bold ml-1 tabular-nums">{r.rating}/5</span>
                  </div>
                </div>
                {r.comment && <p className="text-zinc-400">"{r.comment}"</p>}
                {r.tags && r.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {r.tags.map((t, ti) => (
                      <span key={ti} className="text-[10px] bg-blue-950/60 border border-blue-700/50 text-blue-300 px-2 py-0.5 rounded font-semibold">
                        {t}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Decline Reason Modal */}
      {rejectModalReq && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#111114] rounded-3xl max-w-md w-full p-6 space-y-4 border border-zinc-800">
            <h3 className="text-base font-black text-white">Decline Assignment</h3>
            <p className="text-xs text-zinc-400">
              Please state why you are unable to take task #{rejectModalReq.requestId}.
            </p>
            <input
              type="text"
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="e.g. Attending another coach breakdown / Shift ended."
              className="w-full px-3 py-2 text-xs rounded-xl border border-zinc-700 bg-[#18181D] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600"
            />
            <div className="flex gap-2">
              <button
                onClick={() => setRejectModalReq(null)}
                className="flex-1 py-2 text-xs font-bold border border-zinc-700 text-zinc-300 hover:bg-[#18181D] rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={() => handleReject(rejectModalReq.requestId)}
                className="flex-1 py-2 text-xs font-bold bg-red-600 hover:bg-red-700 text-white rounded-xl cursor-pointer"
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
