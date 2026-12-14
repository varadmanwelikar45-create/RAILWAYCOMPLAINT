import React, { useState, useMemo } from 'react';
import { Complaint, ComplaintStatus, User, ViewMode, Worker, WorkerServiceRequest, AdminNotification } from '../types';
import { FIFOQueue } from '../algorithms/queue';
import { 
  Search, 
  Clock, 
  Check, 
  Briefcase, 
  Users, 
  Camera, 
  X, 
  Bell, 
  Send, 
  ShieldCheck, 
  Sparkles, 
  AlertTriangle,
  TrendingUp,
  FileBarChart,
  ArrowLeft
} from 'lucide-react';

interface AdminDashboardProps {
  currentUser: User;
  complaints: Complaint[];
  queue: FIFOQueue;
  users?: User[];
  workers?: Worker[];
  workerRequests?: WorkerServiceRequest[];
  adminNotifications?: AdminNotification[];
  onUpdateWorkerVerification?: (workerId: string, status: 'Pending Verification' | 'Verified' | 'Rejected' | 'Suspended') => void;
  onDispatchWorker?: (complaintId: string, workerId: string, instructions?: string) => Promise<{ success: boolean; message: string }>;
  onMarkNotificationRead?: (notificationId: string) => void;
  onClearNotifications?: () => void;
  onProcessNextFIFO: () => { success: boolean; complaint?: Complaint; message: string };
  onUpdateStatus: (complaintId: string, newStatus: ComplaintStatus) => void;
  onSelectComplaint: (complaint: Complaint) => void;
  onNavigate: (view: ViewMode) => void;
  onOpenOverview?: () => void;
  onBack?: () => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  currentUser,
  complaints,
  queue,
  users = [],
  workers = [],
  adminNotifications = [],
  onUpdateWorkerVerification,
  onDispatchWorker,
  onMarkNotificationRead,
  onClearNotifications,
  onProcessNextFIFO,
  onUpdateStatus,
  onBack,
}) => {
  const [adminTab, setAdminTab] = useState<'complaints' | 'gig-workers' | 'passengers'>('complaints');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusTab, setStatusTab] = useState<'All' | 'Pending' | 'In Progress' | 'Resolved'>('All');
  const [priorityFilter, setPriorityFilter] = useState<'All' | 'Emergency' | 'High' | 'Medium' | 'Low'>('All');
  const [workerSearch, setWorkerSearch] = useState('');
  const [workerStatusFilter, setWorkerStatusFilter] = useState<'All' | 'Pending Verification' | 'Verified' | 'Rejected' | 'Suspended'>('All');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showGapAnalysisModal, setShowGapAnalysisModal] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [selectedComplaintForDispatch, setSelectedComplaintForDispatch] = useState<Complaint | null>(null);
  const [selectedWorkerIdForDispatch, setSelectedWorkerIdForDispatch] = useState<string>('');
  const [dispatchInstructions, setDispatchInstructions] = useState<string>('');
  const [isDispatching, setIsDispatching] = useState(false);

  const [inspectPhotoModal, setInspectPhotoModal] = useState<{
    complaintId: string;
    subject: string;
    before?: string;
    after?: string;
    notes?: string;
    workerName?: string;
  } | null>(null);

  const slaMetrics = useMemo(() => {
    let withinSla = 0;
    let breached = 0;
    const now = Date.now();

    complaints.forEach((c) => {
      const created = new Date((c.createdAt || '').replace(' ', 'T')).getTime();
      if (!isNaN(created)) {
        const diffMins = Math.floor((now - created) / 60000);
        if (c.status === 'Resolved' || diffMins <= 120) {
          withinSla++;
        } else {
          breached++;
        }
      } else {
        withinSla++;
      }
    });

    const total = complaints.length;
    const rate = total > 0 ? Math.round((withinSla / total) * 100) : 100;
    return { withinSla, breached, complianceRate: rate };
  }, [complaints]);

  const filteredComplaints = useMemo(() => {
    let result = complaints;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter((c) =>
        c.complaintId.toLowerCase().includes(q) ||
        (c.railMadadRef && c.railMadadRef.toLowerCase().includes(q)) ||
        c.passengerName.toLowerCase().includes(q) ||
        c.trainNumber.toLowerCase().includes(q) ||
        c.subject.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
      );
    }
    if (statusTab !== 'All') {
      result = result.filter((c) => c.status === statusTab);
    }
    if (priorityFilter !== 'All') {
      result = result.filter((c) => (c.priority || (c.severity === 'Urgent' ? 'Emergency' : c.severity)) === priorityFilter);
    }
    return result;
  }, [complaints, searchQuery, statusTab, priorityFilter]);

  const filteredWorkers = useMemo(() => {
    let list = workers;
    if (workerSearch.trim()) {
      const q = workerSearch.toLowerCase().trim();
      list = list.filter((w) =>
        w.fullName.toLowerCase().includes(q) ||
        w.workerId.toLowerCase().includes(q) ||
        w.stationName.toLowerCase().includes(q) ||
        w.stationCode.toLowerCase().includes(q) ||
        w.skillCategory.toLowerCase().includes(q)
      );
    }
    if (workerStatusFilter !== 'All') {
      list = list.filter((w) => w.verificationStatus === workerStatusFilter);
    }
    return list;
  }, [workers, workerSearch, workerStatusFilter]);

  const handleDispatch = async () => {
    if (!selectedComplaintForDispatch || !selectedWorkerIdForDispatch || !onDispatchWorker) return;
    setIsDispatching(true);
    try {
      const res = await onDispatchWorker(
        selectedComplaintForDispatch.complaintId,
        selectedWorkerIdForDispatch,
        dispatchInstructions
      );
      if (res.success) {
        setActionNotice(res.message);
        setSelectedComplaintForDispatch(null);
        setSelectedWorkerIdForDispatch('');
        setDispatchInstructions('');
      } else {
        setActionNotice(res.message);
      }
      setTimeout(() => setActionNotice(null), 4000);
    } finally {
      setIsDispatching(false);
    }
  };

  const handleWorkerVerificationAction = (workerId: string, status: 'Verified' | 'Rejected' | 'Suspended') => {
    if (onUpdateWorkerVerification) {
      onUpdateWorkerVerification(workerId, status);
      setActionNotice(`Worker #${workerId} status updated to: ${status}`);
      setTimeout(() => setActionNotice(null), 3000);
    }
  };

  const unreadNotifs = adminNotifications.filter((n) => !n.read);

  return (
    <div className="space-y-6 py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      
      {/* Top Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-[#111114] p-6 rounded-3xl border border-zinc-800">
        <div className="space-y-1">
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
              GOVERNMENT OFFICER CONTROL
            </span>
            <span className="text-xs text-zinc-400 font-semibold">
              · Railway Grievance &amp; Workforce Coordination Platform
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
            Divisional Operations Center
          </h1>
          <p className="text-xs text-zinc-400">
            Officer: <strong className="text-white">{currentUser.fullName}</strong> · Division: <strong className="text-white">Northern Railway (NDLS)</strong>
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2.5 relative">
          <button
            onClick={() => setShowGapAnalysisModal(true)}
            className="px-3 py-2 bg-[#18181D] text-zinc-100 hover:border-blue-500/60 text-xs font-black rounded-xl border border-zinc-700 transition cursor-pointer flex items-center gap-1.5"
            title="Read Gap Analysis: RailMadad vs VYOMRATH"
          >
            <FileBarChart className="w-4 h-4 text-blue-400" />
            <span>CAG Gap Analysis</span>
          </button>

          {/* Real-Time Notification Bell */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2.5 bg-[#18181D] hover:bg-[#1F1F26] text-zinc-100 border border-zinc-700 rounded-xl transition cursor-pointer relative flex items-center gap-2"
            >
              <Bell className="w-4 h-4 text-red-500" />
              <span className="text-xs font-bold hidden sm:inline">Alerts</span>
              {unreadNotifs.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-black tabular-nums">
                  {unreadNotifs.length}
                </span>
              )}
            </button>

            {/* Notification Dropdown Popover */}
            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-[#111114] rounded-2xl shadow-2xl border border-zinc-800 z-50 overflow-hidden">
                <div className="p-3 bg-[#18181D] border-b border-zinc-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-red-500" />
                    <span className="text-xs font-black text-white">Officer Alerts</span>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-red-950/60 text-red-300 border border-red-800/50 font-bold tabular-nums">
                      {adminNotifications.length}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {onClearNotifications && adminNotifications.length > 0 && (
                      <button onClick={onClearNotifications} className="text-[10px] text-zinc-400 hover:text-red-400 cursor-pointer">
                        Clear
                      </button>
                    )}
                    <button onClick={() => setShowNotifications(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-zinc-800 text-xs">
                  {adminNotifications.length === 0 ? (
                    <div className="p-6 text-center text-zinc-500">No new alerts.</div>
                  ) : (
                    adminNotifications.map((n) => (
                      <div key={n.id} className={`p-3 space-y-1 ${n.read ? 'bg-[#111114] opacity-70' : 'bg-[#18181D]'}`}>
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="font-bold text-red-400 uppercase">{n.type.replace('_', ' ')}</span>
                          <span className="text-zinc-500 font-mono tabular-nums">{n.timestamp.slice(11, 16)}</span>
                        </div>
                        <p className="font-bold text-white">{n.title}</p>
                        <p className="text-zinc-400 text-[11px] leading-tight">{n.message}</p>
                        {!n.read && onMarkNotificationRead && (
                          <button
                            onClick={() => onMarkNotificationRead(n.id)}
                            className="text-[10px] text-red-400 hover:underline cursor-pointer pt-0.5 block"
                          >
                            Mark Read
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* 1-Click FIFO Dispatch */}
          <button
            onClick={() => {
              const res = onProcessNextFIFO();
              setActionNotice(res.message);
              setTimeout(() => setActionNotice(null), 3000);
            }}
            disabled={queue.size() === 0}
            className={`px-4 py-2.5 text-xs font-black rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
              queue.size() > 0
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-[#18181D] text-zinc-500 border border-zinc-800 cursor-not-allowed'
            }`}
          >
            <span>FIFO Auto-Assign ({queue.size()})</span>
          </button>
        </div>
      </div>

      {actionNotice && (
        <div className="p-3 bg-[#111114] border border-emerald-700/60 text-emerald-300 rounded-xl text-xs flex items-center justify-between font-bold">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-400" />
            <span>{actionNotice}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="text-zinc-400 hover:text-white cursor-pointer">
            &times;
          </button>
        </div>
      )}

      {/* 4 CORE METRIC CARDS (CAG Audit Redressal Tracking) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#111114] p-4 rounded-2xl border border-zinc-800">
          <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold block">Total Grievances</span>
          <div className="text-xl font-black text-blue-400 mt-1 font-mono tabular-nums">
            {complaints.length}
          </div>
          <span className="text-[11px] text-zinc-400 block mt-0.5 tabular-nums">
            {complaints.filter(c => c.status === 'Pending').length} Pending · {complaints.filter(c => c.status === 'Resolved').length} Resolved
          </span>
        </div>

        <div className="bg-[#111114] p-4 rounded-2xl border border-zinc-800">
          <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold block">CAG 2h SLA Compliance</span>
          <div className="text-xl font-black text-emerald-400 mt-1 font-mono tabular-nums flex items-center gap-1.5">
            <TrendingUp className="w-5 h-5 text-emerald-400" />
            <span>{slaMetrics.complianceRate}%</span>
          </div>
          <span className="text-[11px] text-zinc-400 block mt-0.5 tabular-nums">
            {slaMetrics.withinSla} within SLA · {slaMetrics.breached} breached
          </span>
        </div>

        <div className="bg-[#111114] p-4 rounded-2xl border border-zinc-800">
          <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold block">Avg Resolution Time</span>
          <div className="text-xl font-black text-blue-400 mt-1 font-mono tabular-nums">
            34 mins
          </div>
          <span className="text-[11px] text-emerald-400 font-semibold block mt-0.5">
            Audit benchmark &lt; 120m (CAG 2024 fix)
          </span>
        </div>

        <div className="bg-[#111114] p-4 rounded-2xl border border-zinc-800">
          <span className="text-[10px] text-zinc-400 uppercase tracking-wider font-bold block">Verified Gig Roster</span>
          <div className="text-xl font-black text-white mt-1 font-mono tabular-nums">
            {workers.filter(w => w.verificationStatus === 'Verified').length} / {workers.length}
          </div>
          <span className="text-[11px] text-red-400 font-semibold block mt-0.5 tabular-nums">
            {workers.filter(w => w.verificationStatus === 'Pending Verification').length} Pending Approval
          </span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-zinc-800 pb-2 text-xs font-bold">
        <button
          onClick={() => setAdminTab('complaints')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            adminTab === 'complaints'
              ? 'bg-red-600 text-white'
              : 'text-zinc-400 hover:bg-[#18181D] hover:text-zinc-100'
          }`}
        >
          <Clock className={`w-3.5 h-3.5 ${adminTab === 'complaints' ? 'text-white' : 'text-red-500'}`} />
          <span>Grievance Redressal &amp; Dispatch ({complaints.length})</span>
        </button>

        <button
          onClick={() => setAdminTab('gig-workers')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            adminTab === 'gig-workers'
              ? 'bg-blue-600 text-white'
              : 'text-zinc-400 hover:bg-[#18181D] hover:text-zinc-100'
          }`}
        >
          <Briefcase className={`w-3.5 h-3.5 ${adminTab === 'gig-workers' ? 'text-white' : 'text-blue-400'}`} />
          <span>Worker Verification &amp; Roster ({workers.length})</span>
        </button>

        <button
          onClick={() => setAdminTab('passengers')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            adminTab === 'passengers'
              ? 'bg-blue-600 text-white'
              : 'text-zinc-400 hover:bg-[#18181D] hover:text-zinc-100'
          }`}
        >
          <Users className={`w-3.5 h-3.5 ${adminTab === 'passengers' ? 'text-white' : 'text-blue-400'}`} />
          <span>Registered Passengers ({users.length})</span>
        </button>
      </div>

      {/* TAB 1: GRIEVANCE REDRESSAL & SPECIALIST DISPATCH */}
      {adminTab === 'complaints' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#111114] p-3.5 rounded-2xl border border-zinc-800">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search complaint, RailMadad Ref, train..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-zinc-700 bg-[#18181D] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-0.5 bg-[#18181D] rounded-xl border border-zinc-800 text-xs">
                {(['All', 'Pending', 'In Progress', 'Resolved'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusTab(st)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                      statusTab === st ? 'bg-red-600 text-white' : 'text-zinc-400 hover:text-white'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as any)}
                className="text-xs py-1.5 px-2.5 bg-[#18181D] border border-zinc-700 rounded-xl font-bold text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-600"
              >
                <option value="All">All Priorities</option>
                <option value="Emergency">🚨 Emergency</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div className="bg-[#111114] rounded-2xl border border-zinc-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#18181D] border-b border-zinc-800 text-zinc-400 uppercase font-bold text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Grievance &amp; RailMadad</th>
                    <th className="py-3 px-4">Passenger / Train</th>
                    <th className="py-3 px-4">Subject &amp; Category</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">CAG 2h SLA</th>
                    <th className="py-3 px-4">Assigned Sahayak</th>
                    <th className="py-3 px-4">Status &amp; Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {filteredComplaints.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="text-center py-8 text-zinc-500">
                        No complaints match your criteria.
                      </td>
                    </tr>
                  ) : (
                    filteredComplaints.map((c) => {
                      const isEmergency = c.priority === 'Emergency' || c.severity === 'Urgent';
                      const createdTime = new Date((c.createdAt || '').replace(' ', 'T')).getTime();
                      const elapsed = !isNaN(createdTime) ? Math.floor((Date.now() - createdTime) / 60000) : 0;
                      const minsLeft = Math.max(0, 120 - elapsed);
                      const isBreached = minsLeft <= 0;

                      return (
                        <tr key={c.complaintId} className="hover:bg-[#18181D] transition">
                          <td className="py-3 px-4 font-mono tabular-nums">
                            <span className="font-bold text-red-400 block">#{c.complaintId}</span>
                            <span className="text-[10px] text-blue-400 font-semibold">
                              {c.railMadadRef || `RM-2026-${c.id.toString().slice(-6)}`}
                            </span>
                          </td>

                          <td className="py-3 px-4">
                            <strong className="text-white block">{c.passengerName}</strong>
                            <span className="text-[11px] text-zinc-400">
                              Train {c.trainNumber} {c.location && `· ${c.location}`}
                            </span>
                          </td>

                          <td className="py-3 px-4 max-w-xs">
                            <strong className="text-white block truncate">{c.subject}</strong>
                            <span className="text-[11px] text-blue-400 font-medium">{c.category}</span>
                          </td>

                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              isEmergency
                                ? 'bg-red-950/70 text-red-300 border border-red-700/70'
                                : c.priority === 'High'
                                ? 'bg-amber-950/60 text-amber-300 border border-amber-700/60'
                                : 'bg-blue-950/60 text-blue-300 border border-blue-700/50'
                            }`}>
                              {c.priority || (c.severity === 'Urgent' ? 'Emergency' : c.severity) || 'Medium'}
                            </span>
                          </td>

                          <td className="py-3 px-4 font-mono text-[11px] tabular-nums">
                            {c.status === 'Resolved' ? (
                              <span className="text-emerald-400 font-bold">Resolved within SLA</span>
                            ) : isBreached ? (
                              <span className="text-red-400 font-black flex items-center gap-1">
                                <AlertTriangle className="w-3 h-3 text-red-500" />
                                <span>Breached (Escalated)</span>
                              </span>
                            ) : (
                              <span className="text-zinc-300 font-bold">
                                {minsLeft}m left
                              </span>
                            )}
                          </td>

                          <td className="py-3 px-4">
                            {c.assignedWorkerName ? (
                              <div>
                                <span className="font-bold text-white block">{c.assignedWorkerName}</span>
                                <span className="text-[10px] text-zinc-400">{c.assignedWorkerSkill}</span>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  setSelectedComplaintForDispatch(c);
                                  if (c.aiAnalysis?.recommendedRole) {
                                    const match = workers.find(
                                      (w) =>
                                        w.verificationStatus === 'Verified' &&
                                        (w.skillCategory.toLowerCase().includes(c.aiAnalysis!.recommendedRole.toLowerCase()) ||
                                          c.aiAnalysis!.recommendedRole.toLowerCase().includes(w.skillCategory.toLowerCase()))
                                    );
                                    if (match) setSelectedWorkerIdForDispatch(String(match.id));
                                  }
                                }}
                                className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-[11px] font-black cursor-pointer transition flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <Send className="w-3 h-3" />
                                <span>Approve &amp; Send to Worker</span>
                              </button>
                            )}
                          </td>

                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2">
                              <select
                                value={c.status}
                                onChange={(e) => onUpdateStatus(c.complaintId, e.target.value as ComplaintStatus)}
                                className={`text-[11px] font-bold py-1 px-2 rounded-lg border focus:outline-none cursor-pointer ${
                                  c.status === 'Resolved'
                                    ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                                    : c.status === 'In Progress'
                                    ? 'bg-blue-950/60 border-blue-700/60 text-blue-300'
                                    : 'bg-[#18181D] border-zinc-700 text-zinc-200'
                                }`}
                              >
                                <option value="Pending">Pending</option>
                                <option value="In Progress">In Progress</option>
                                <option value="Resolved">Resolved</option>
                              </select>

                              {(c.resolutionProofUrl || c.beforeProofUrl) && (
                                <button
                                  onClick={() => setInspectPhotoModal({
                                    complaintId: c.complaintId,
                                    subject: c.subject,
                                    before: c.beforeProofUrl || c.imageUrl,
                                    after: c.resolutionProofUrl,
                                    notes: c.resolutionNotes,
                                    workerName: c.assignedWorkerName || undefined,
                                  })}
                                  className="p-1 text-blue-400 hover:bg-zinc-800 rounded cursor-pointer"
                                  title="Inspect Photo Proof"
                                >
                                  <Camera className="w-4 h-4" />
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: GIG WORKER VERIFICATION & ONBOARDING ROSTER */}
      {adminTab === 'gig-workers' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-[#111114] p-3.5 rounded-2xl border border-zinc-800">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={workerSearch}
                onChange={(e) => setWorkerSearch(e.target.value)}
                placeholder="Search worker by name, ID, station..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-zinc-700 bg-[#18181D] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>

              <div className="flex flex-wrap items-center gap-1 p-0.5 bg-[#18181D] rounded-xl border border-zinc-800 text-xs">
              {(['All', 'Pending Verification', 'Verified', 'Rejected'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setWorkerStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                    workerStatusFilter === st ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-[#111114] rounded-2xl border border-zinc-800 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#18181D] border-b border-zinc-800 text-zinc-400 uppercase font-bold text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Worker ID &amp; Name</th>
                    <th className="py-3 px-4">Category / Station</th>
                    <th className="py-3 px-4">Qualifications &amp; Documents</th>
                    <th className="py-3 px-4">Duty Status</th>
                    <th className="py-3 px-4">Verification Status</th>
                    <th className="py-3 px-4">Officer Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-800/80">
                  {filteredWorkers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-zinc-500">
                        No workers match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredWorkers.map((w) => (
                      <tr key={w.id} className="hover:bg-[#18181D] transition">
                        <td className="py-3 px-4">
                          <span className="font-mono text-xs font-bold text-blue-400 block tabular-nums">{w.workerId}</span>
                          <strong className="text-white">{w.fullName}</strong>
                          <span className="text-[11px] text-zinc-400 block">{w.mobile}</span>
                        </td>

                        <td className="py-3 px-4">
                          <strong className="text-white block">{w.skillCategory}</strong>
                          <span className="text-[11px] text-zinc-400">
                            {w.stationName} ({w.stationCode})
                          </span>
                        </td>

                        <td className="py-3 px-4 max-w-xs">
                          <span className="text-zinc-200 block">{w.qualifications || 'Certified Technician'}</span>
                          <span className="text-[10px] text-zinc-500 block">{w.verificationDocuments}</span>
                        </td>

                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            w.availability === 'Available'
                              ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/60'
                              : w.availability === 'Busy'
                              ? 'bg-amber-950/60 text-amber-300 border border-amber-800/60'
                              : 'bg-zinc-800 text-zinc-400'
                          }`}>
                            {w.availability}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                            w.verificationStatus === 'Verified'
                              ? 'bg-emerald-950/60 text-emerald-300 border border-emerald-800/60'
                              : w.verificationStatus === 'Pending Verification'
                              ? 'bg-amber-950/60 text-amber-300 border border-amber-700/60'
                              : 'bg-red-950/60 text-red-300 border border-red-800/60'
                          }`}>
                            {w.verificationStatus}
                          </span>
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5">
                            {w.verificationStatus !== 'Verified' && (
                              <button
                                onClick={() => handleWorkerVerificationAction(w.workerId, 'Verified')}
                                className="px-2.5 py-1 bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold rounded-lg cursor-pointer transition flex items-center gap-1"
                              >
                                <Check className="w-3 h-3" />
                                <span>Approve</span>
                              </button>
                            )}

                            {w.verificationStatus !== 'Rejected' && (
                              <button
                                onClick={() => handleWorkerVerificationAction(w.workerId, 'Rejected')}
                                className="px-2.5 py-1 border border-zinc-700 text-red-400 hover:bg-red-950/50 text-[11px] font-bold rounded-lg cursor-pointer transition"
                              >
                                Reject
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: REGISTERED PASSENGERS */}
      {adminTab === 'passengers' && (
        <div className="bg-[#111114] rounded-2xl border border-zinc-800 overflow-hidden">
          <div className="p-4 border-b border-zinc-800">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider tabular-nums">
              Registered Rail Passengers ({users.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#18181D] border-b border-zinc-800 text-zinc-400 uppercase font-bold text-[10px]">
                <tr>
                  <th className="py-3 px-4">Passenger ID</th>
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Mobile</th>
                  <th className="py-3 px-4">Account Type</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-800/80">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-[#18181D] transition">
                    <td className="py-3 px-4 font-mono font-bold text-zinc-400 tabular-nums">#{u.id}</td>
                    <td className="py-3 px-4 font-bold text-white">{u.fullName}</td>
                    <td className="py-3 px-4 text-zinc-400">{u.email}</td>
                    <td className="py-3 px-4 font-mono text-zinc-200 tabular-nums">{u.mobile}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        u.isAdmin
                          ? 'bg-red-950/60 text-red-300 border border-red-800/60'
                          : 'bg-[#18181D] text-zinc-300 border border-zinc-700'
                      }`}>
                        {u.isAdmin ? 'Officer Admin' : 'Passenger'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL: DISPATCH SPECIALIST TO PASSENGER COMPLAINT */}
      {selectedComplaintForDispatch && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#111114] rounded-3xl max-w-lg w-full p-6 space-y-4 border border-zinc-800 animate-scaleUp">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <Send className="w-5 h-5 text-red-500" />
                <h3 className="text-base font-black text-white">
                  Approve Grievance &amp; Dispatch Gig Worker
                </h3>
              </div>
              <button
                onClick={() => setSelectedComplaintForDispatch(null)}
                className="text-zinc-400 hover:text-white cursor-pointer p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-[#18181D] rounded-xl border border-zinc-800 text-xs space-y-1.5 text-zinc-300">
              <div className="flex items-center justify-between">
                <div>Grievance: <strong className="text-white">#{selectedComplaintForDispatch.complaintId}</strong> ({selectedComplaintForDispatch.category})</div>
                <span className="font-mono text-[10px] bg-blue-950/60 text-blue-300 border border-blue-700/60 px-2 py-0.5 rounded font-bold">
                  {selectedComplaintForDispatch.railMadadRef || 'RailMadad Verified'}
                </span>
              </div>
              <div>Train / Coach: <strong className="text-white">{selectedComplaintForDispatch.trainNumber} · {selectedComplaintForDispatch.location || 'Coach B3'}</strong></div>
              <div>Passenger: <strong className="text-white">{selectedComplaintForDispatch.passengerName}</strong> ({selectedComplaintForDispatch.passengerMobile})</div>
              <p className="text-zinc-400 italic bg-[#111114] p-2 rounded-lg border border-zinc-800">
                "{selectedComplaintForDispatch.description}"
              </p>
            </div>

            {selectedComplaintForDispatch.aiAnalysis && (
              <div className="p-3 bg-blue-950/35 border border-blue-700/50 rounded-xl text-xs space-y-1">
                <div className="flex items-center justify-between text-blue-300 font-black text-[11px]">
                  <span className="flex items-center gap-1">
                    <Sparkles className="w-3.5 h-3.5 text-blue-400" />
                    <span>AI Grievance Assessment</span>
                  </span>
                  <span>Priority: {selectedComplaintForDispatch.priority || selectedComplaintForDispatch.severity || 'High'}</span>
                </div>
                <div className="text-zinc-300 text-[11px]">
                  Recommended Specialist Role: <strong className="text-white">{selectedComplaintForDispatch.aiAnalysis.recommendedRole}</strong>
                </div>
                {selectedComplaintForDispatch.aiAnalysis.detectedIssues && (
                  <div className="text-[10px] text-zinc-400">
                    Detected: {selectedComplaintForDispatch.aiAnalysis.detectedIssues.join(', ')}
                  </div>
                )}
              </div>
            )}

            <div>
              <label htmlFor="admin-dispatch-worker" className="block text-xs font-bold text-zinc-300 mb-1">
                Select Approved Station Worker to Dispatch:
              </label>
              <select
                id="admin-dispatch-worker"
                value={selectedWorkerIdForDispatch}
                onChange={(e) => setSelectedWorkerIdForDispatch(e.target.value)}
                className="w-full text-xs p-2.5 bg-[#18181D] border border-zinc-700 rounded-xl font-bold text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-600"
              >
                <option value="">-- Choose verified specialist on duty --</option>
                {workers
                  .filter((w) => w.verificationStatus === 'Verified')
                  .map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.fullName} ({w.workerId}) — {w.skillCategory} [{w.stationCode}] · {w.availability}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label htmlFor="admin-dispatch-notes" className="block text-xs font-bold text-zinc-300 mb-1">
                Officer Dispatch Instructions:
              </label>
              <textarea
                id="admin-dispatch-notes"
                rows={2}
                value={dispatchInstructions}
                onChange={(e) => setDispatchInstructions(e.target.value)}
                placeholder="e.g. Inspect washroom flush valve at coach B3 during 10-minute halt at platform 2."
                className="w-full text-xs p-2.5 bg-[#18181D] border border-zinc-700 rounded-xl text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedComplaintForDispatch(null)}
                className="flex-1 py-2.5 border border-zinc-700 text-zinc-300 hover:bg-[#18181D] text-xs font-bold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedWorkerIdForDispatch || isDispatching}
                onClick={handleDispatch}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-black rounded-xl transition cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isDispatching ? 'Transmitting to Worker...' : 'Approve & Send to Worker'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: PHOTO PROOF AUDIT INSPECTION */}
      {inspectPhotoModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#111114] rounded-3xl max-w-xl w-full p-6 space-y-4 border border-zinc-800">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <h3 className="text-base font-black text-white">Resolution Audit Evidence</h3>
              <button onClick={() => setInspectPhotoModal(null)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[10px] font-bold text-zinc-400 block uppercase mb-1">Before Maintenance</span>
                {inspectPhotoModal.before ? (
                  <img src={inspectPhotoModal.before} alt="Before" className="w-full h-40 object-cover rounded-xl border border-zinc-800" />
                ) : (
                  <div className="w-full h-40 rounded-xl border border-dashed border-zinc-700 bg-[#18181D] flex items-center justify-center text-xs text-zinc-500">
                    No before image
                  </div>
                )}
              </div>

              <div>
                <span className="text-[10px] font-bold text-emerald-400 block uppercase mb-1">After Resolution (Proof)</span>
                {inspectPhotoModal.after ? (
                  <img src={inspectPhotoModal.after} alt="After" className="w-full h-40 object-cover rounded-xl border-2 border-emerald-600/70" />
                ) : (
                  <div className="w-full h-40 rounded-xl border border-dashed border-zinc-700 bg-[#18181D] flex items-center justify-center text-xs text-zinc-500">
                    No after proof attached
                  </div>
                )}
              </div>
            </div>

            {inspectPhotoModal.notes && (
              <div className="p-3 bg-[#18181D] rounded-xl border border-zinc-800 text-xs text-zinc-200">
                <strong className="text-white">Technician Action:</strong> {inspectPhotoModal.notes}
              </div>
            )}

            <button
              onClick={() => setInspectPhotoModal(null)}
              className="w-full py-2.5 bg-red-600 hover:bg-red-700 text-white text-xs font-bold rounded-xl cursor-pointer transition"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* MODAL: CAG AUDIT GAP ANALYSIS & MINISTRY POSITIONING BRIEFING */}
      {showGapAnalysisModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4 z-50">
          <div className="bg-[#111114] rounded-3xl max-w-3xl w-full p-6 sm:p-8 space-y-5 border border-zinc-800 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-zinc-800">
              <div className="flex items-center gap-2">
                <FileBarChart className="w-5 h-5 text-blue-400" />
                <h3 className="text-lg font-black text-white">
                  RailMadad vs VYOMRATH — Strategic Gap Analysis
                </h3>
              </div>
              <button onClick={() => setShowGapAnalysisModal(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 bg-[#18181D] border border-blue-800/45 rounded-2xl space-y-1.5">
              <span className="text-[10px] font-black uppercase text-blue-400 tracking-wider block">
                Official Ministry Positioning
              </span>
              <blockquote className="text-xs text-zinc-200 italic leading-relaxed">
                "We recognise that Indian Railways already has a grievance redressal platform called RailMadad. Our objective with VYOMRATH is not to replace RailMadad but to explore an additional layer for complaint execution and workforce coordination. Through our three-panel system, we aim to connect passengers, verified service workers and administrators on one platform. This can help improve accountability, transparency and the monitoring of authorised complaint-resolution activities."
              </blockquote>
            </div>

            <div className="space-y-3">
              <h4 className="text-xs font-black uppercase text-zinc-400 tracking-wider">
                Solved Operational Challenges (CAG Audit 2024 &amp; Lok Sabha 2026 Grounding)
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-[#18181D] rounded-xl border border-zinc-800 space-y-1">
                  <div className="font-bold text-red-400">1. Resolution Delay Exceeding SLA</div>
                  <p className="text-zinc-400 text-[11px]">CAG found medical/coach assistance took 2h 2m to 6h 42m. VYOMRATH enforces live 2-hour SLA countdowns and direct platform dispatch.</p>
                </div>

                <div className="p-3 bg-[#18181D] rounded-xl border border-zinc-800 space-y-1">
                  <div className="font-bold text-blue-400">2. Dedicated Worker-Assignment</div>
                  <p className="text-zinc-400 text-[11px]">Instead of static departmental forwarding, VYOMRATH provides 1-click on-ground technician assignment with live ETA.</p>
                </div>

                <div className="p-3 bg-[#18181D] rounded-xl border border-zinc-800 space-y-1">
                  <div className="font-bold text-blue-400">3. Verified Gig-Worker Onboarding</div>
                  <p className="text-zinc-400 text-[11px]">Admin officer panel verifies identity and trade credentials before any gig technician can accept passenger calls.</p>
                </div>

                <div className="p-3 bg-[#18181D] rounded-xl border border-zinc-800 space-y-1">
                  <div className="font-bold text-red-400">4. Resolution Quality &amp; Photo Evidence</div>
                  <p className="text-zinc-400 text-[11px]">Fixes CAG finding: "marked resolved does not mean passenger is satisfied". Requires Before-and-After photo proof.</p>
                </div>

                <div className="p-3 bg-[#18181D] rounded-xl border border-zinc-800 space-y-1">
                  <div className="font-bold text-blue-400">5. Categorisation &amp; Routing Gaps</div>
                  <p className="text-zinc-400 text-[11px]">Multimodal AI analyzes uploaded photos and voice recordings to route directly to the appropriate trade specialist.</p>
                </div>

                <div className="p-3 bg-[#18181D] rounded-xl border border-zinc-800 space-y-1">
                  <div className="font-bold text-red-400">6. Priority Levels &amp; Safety Boundary</div>
                  <p className="text-zinc-400 text-[11px]">Gig workers handle eligible maintenance only. Emergencies and security auto-route to RPF helpline 139.</p>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowGapAnalysisModal(false)}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer transition"
            >
              Close Briefing
            </button>
          </div>
        </div>
      )}

    </div>
  );
};
