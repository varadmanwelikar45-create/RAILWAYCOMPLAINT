import React, { useState, useMemo } from 'react';
import { Complaint, ComplaintStatus, User, ViewMode, Worker, WorkerServiceRequest, AdminNotification } from '../types';
import { FIFOQueue } from '../algorithms/queue';
import { getWorkerSkillImage } from '../data/serviceVisuals';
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
  ArrowLeft,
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
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const [selectedComplaintForDispatch, setSelectedComplaintForDispatch] = useState<Complaint | null>(null);
  const [selectedWorkerIdForDispatch, setSelectedWorkerIdForDispatch] = useState<string>('');
  const [dispatchInstructions, setDispatchInstructions] = useState<string>('');
  const [isDispatching, setIsDispatching] = useState(false);

  const [previewWorkerPhoto, setPreviewWorkerPhoto] = useState<{
    name: string;
    workerId: string;
    photo: string;
    skill: string;
    station: string;
  } | null>(null);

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
      setActionNotice(res.message);
      if (res.success) {
        setSelectedComplaintForDispatch(null);
        setSelectedWorkerIdForDispatch('');
        setDispatchInstructions('');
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
  const verifiedWorkersCount = workers.filter((w) => w.verificationStatus === 'Verified').length;
  const pendingWorkersCount = workers.filter((w) => w.verificationStatus === 'Pending Verification').length;

  return (
    <div className="space-y-6 py-6 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
      {/* Top Header */}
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
            <span className="text-[10px] font-black text-indigo-700 uppercase tracking-wider">
              OFFICER CONTROL ROOM
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Divisional Operations Center
          </h1>
          <p className="text-xs text-slate-600">
            Officer: <strong className="text-slate-900">{currentUser.fullName}</strong> · Live Cross-Device Sync Active
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 relative">
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2.5 bg-slate-50 hover:bg-blue-50 text-slate-800 border border-slate-200 rounded-xl transition cursor-pointer relative flex items-center gap-2"
            >
              <Bell className="w-4 h-4 text-orange-600" />
              <span className="text-xs font-bold hidden sm:inline">Alerts</span>
              {unreadNotifs.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-orange-600 text-white text-[10px] font-black tabular-nums">
                  {unreadNotifs.length}
                </span>
              )}
            </button>

            {showNotifications && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden">
                <div className="p-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-blue-600" />
                    <span className="text-xs font-black text-slate-900">Officer Alerts ({adminNotifications.length})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {onClearNotifications && adminNotifications.length > 0 && (
                      <button onClick={onClearNotifications} className="text-[10px] text-slate-600 hover:text-orange-600 cursor-pointer font-bold">
                        Clear
                      </button>
                    )}
                    <button onClick={() => setShowNotifications(false)} className="text-slate-500 hover:text-slate-900 cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 text-xs">
                  {adminNotifications.length === 0 ? (
                    <div className="p-6 text-center text-slate-500">No new alerts.</div>
                  ) : (
                    adminNotifications.map((n) => (
                      <div key={n.id} className={`p-3 space-y-1 ${n.read ? 'bg-white opacity-75' : 'bg-blue-50/50'}`}>
                        <div className="flex justify-between items-center text-[10px]">
                          <span className="font-bold text-orange-600 uppercase">{n.type.replace('_', ' ')}</span>
                          <span className="text-slate-500 font-mono tabular-nums">{n.timestamp.slice(11, 16)}</span>
                        </div>
                        <p className="font-bold text-slate-900">{n.title}</p>
                        <p className="text-slate-600 text-[11px] leading-tight">{n.message}</p>
                        {!n.read && onMarkNotificationRead && (
                          <button
                            onClick={() => onMarkNotificationRead(n.id)}
                            className="text-[10px] text-blue-600 hover:underline cursor-pointer pt-0.5 block font-bold"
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

          <button
            onClick={() => {
              const res = onProcessNextFIFO();
              setActionNotice(res.message);
              setTimeout(() => setActionNotice(null), 3000);
            }}
            disabled={queue.size() === 0}
            className={`px-4 py-2.5 text-xs font-black rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
              queue.size() > 0
                ? 'bg-orange-600 text-white hover:bg-orange-700'
                : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
            }`}
          >
            <span>FIFO Next ({queue.size()})</span>
          </button>
        </div>
      </div>

      {actionNotice && (
        <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-900 rounded-xl text-xs flex items-center justify-between font-bold">
          <div className="flex items-center gap-2">
            <Check className="w-4 h-4 text-emerald-600" />
            <span>{actionNotice}</span>
          </div>
          <button onClick={() => setActionNotice(null)} className="text-slate-500 hover:text-slate-900 cursor-pointer">
            &times;
          </button>
        </div>
      )}

      {/* 4 CORE METRIC CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white/95 p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block">Total Grievances</span>
          <div className="text-2xl font-black text-orange-600 mt-1 font-mono tabular-nums">
            {complaints.length}
          </div>
          <span className="text-[11px] text-slate-600 block mt-0.5 tabular-nums">
            {complaints.filter((c) => c.status === 'Pending').length} Pending · {complaints.filter((c) => c.status === 'Resolved').length} Resolved
          </span>
        </div>

        <div className="bg-white/95 p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block">Total Gig Workers</span>
          <div className="text-2xl font-black text-blue-700 mt-1 font-mono tabular-nums">
            {workers.length}
          </div>
          <span className="text-[11px] text-slate-600 font-semibold block mt-0.5 tabular-nums">
            {verifiedWorkersCount} Verified · {pendingWorkersCount} Pending
          </span>
        </div>

        <div className="bg-white/95 p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block">2h SLA Compliance</span>
          <div className="text-2xl font-black text-emerald-600 mt-1 font-mono tabular-nums flex items-center gap-1.5">
            <TrendingUp className="w-5 h-5" />
            <span>{slaMetrics.complianceRate}%</span>
          </div>
          <span className="text-[11px] text-slate-600 block mt-0.5 tabular-nums">
            {slaMetrics.withinSla} within SLA
          </span>
        </div>

        <div className="bg-white/95 p-4 rounded-2xl border border-slate-200 shadow-2xs">
          <span className="text-[10px] text-slate-500 uppercase tracking-wider font-bold block">Registered Passengers</span>
          <div className="text-2xl font-black text-indigo-700 mt-1 font-mono tabular-nums">
            {users.length}
          </div>
          <span className="text-[11px] text-slate-600 block mt-0.5">Active Portal Accounts</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2 text-xs font-bold">
        <button
          onClick={() => setAdminTab('complaints')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            adminTab === 'complaints'
              ? 'bg-orange-600 text-white'
              : 'bg-white/80 text-slate-700 hover:bg-white border border-slate-200'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Complaints &amp; Worker Dispatch ({complaints.length})</span>
        </button>

        <button
          onClick={() => setAdminTab('gig-workers')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            adminTab === 'gig-workers'
              ? 'bg-blue-600 text-white'
              : 'bg-white/80 text-slate-700 hover:bg-white border border-slate-200'
          }`}
        >
          <Briefcase className="w-3.5 h-3.5" />
          <span>Gig Workers &amp; Photos ({workers.length})</span>
        </button>

        <button
          onClick={() => setAdminTab('passengers')}
          className={`px-4 py-2 rounded-xl transition cursor-pointer flex items-center gap-2 tabular-nums ${
            adminTab === 'passengers'
              ? 'bg-indigo-600 text-white'
              : 'bg-white/80 text-slate-700 hover:bg-white border border-slate-200'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Passengers ({users.length})</span>
        </button>
      </div>

      {/* TAB 1: COMPLAINTS & DISPATCH */}
      {adminTab === 'complaints' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white/95 p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search complaint, train, passenger..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 rounded-xl border border-slate-200 text-xs">
                {(['All', 'Pending', 'In Progress', 'Resolved'] as const).map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusTab(st)}
                    className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                      statusTab === st ? 'bg-orange-600 text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as any)}
                className="text-xs py-1.5 px-2.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="All">All Priorities</option>
                <option value="Emergency">Emergency</option>
                <option value="High">High</option>
                <option value="Medium">Medium</option>
                <option value="Low">Low</option>
              </select>
            </div>
          </div>

          <div className="bg-white/95 rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold text-[10px]">
                  <tr>
                    <th className="py-3 px-4">ID</th>
                    <th className="py-3 px-4">Passenger / Train</th>
                    <th className="py-3 px-4">Issue &amp; Category</th>
                    <th className="py-3 px-4">Priority</th>
                    <th className="py-3 px-4">Assigned Worker</th>
                    <th className="py-3 px-4">Status &amp; Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredComplaints.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-500">
                        No complaints match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredComplaints.map((c) => {
                      const isEmergency = c.priority === 'Emergency' || c.severity === 'Urgent';
                      return (
                        <tr key={c.complaintId} className="hover:bg-blue-50/40 transition">
                          <td className="py-3 px-4 font-mono tabular-nums">
                            <span className="font-bold text-orange-600 block">#{c.complaintId}</span>
                            <span className="text-[10px] text-blue-700 font-semibold">
                              {c.railMadadRef || `RM-2026`}
                            </span>
                          </td>

                          <td className="py-3 px-4">
                            <strong className="text-slate-900 block">{c.passengerName}</strong>
                            <span className="text-[11px] text-slate-600">
                              Train {c.trainNumber} {c.location && `· ${c.location}`}
                            </span>
                          </td>

                          <td className="py-3 px-4 max-w-xs">
                            <strong className="text-slate-900 block truncate">{c.subject}</strong>
                            <span className="text-[11px] text-blue-700 font-medium">{c.category}</span>
                          </td>

                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              isEmergency
                                ? 'bg-rose-100 text-rose-800 border border-rose-200'
                                : c.priority === 'High'
                                ? 'bg-amber-100 text-amber-800 border border-amber-200'
                                : 'bg-blue-100 text-blue-800 border border-blue-200'
                            }`}>
                              {c.priority || (c.severity === 'Urgent' ? 'Emergency' : c.severity) || 'Medium'}
                            </span>
                          </td>

                          <td className="py-3 px-4">
                            {c.assignedWorkerName ? (
                              <div className="space-y-1">
                                <span className="font-bold text-slate-900 block">{c.assignedWorkerName}</span>
                                <span className="text-[10px] text-slate-600 block">{c.assignedWorkerSkill}</span>
                                <button
                                  onClick={() => {
                                    setSelectedComplaintForDispatch(c);
                                    setSelectedWorkerIdForDispatch(c.assignedWorkerId ? String(c.assignedWorkerId) : '');
                                  }}
                                  className="text-[10px] font-bold text-blue-700 hover:underline cursor-pointer"
                                >
                                  Reassign Worker
                                </button>
                              </div>
                            ) : (
                              <button
                                onClick={() => {
                                  setSelectedComplaintForDispatch(c);
                                  const match = workers.find(
                                    (w) =>
                                      w.verificationStatus === 'Verified' &&
                                      (!c.aiAnalysis?.recommendedRole ||
                                        w.skillCategory.toLowerCase().includes(c.aiAnalysis.recommendedRole.toLowerCase()))
                                  );
                                  if (match) setSelectedWorkerIdForDispatch(String(match.id));
                                }}
                                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-black cursor-pointer transition flex items-center gap-1.5 whitespace-nowrap"
                              >
                                <Send className="w-3 h-3" />
                                <span>Assign Worker</span>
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
                                    ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                                    : c.status === 'In Progress'
                                    ? 'bg-blue-50 border-blue-300 text-blue-800'
                                    : 'bg-white border-slate-300 text-slate-800'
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
                                  className="p-1 text-blue-600 hover:bg-blue-50 rounded cursor-pointer"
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

      {/* TAB 2: GIG WORKERS & VERIFICATION PHOTOS */}
      {adminTab === 'gig-workers' && (
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 bg-white/95 p-3.5 rounded-2xl border border-slate-200 shadow-2xs">
            <div className="relative flex-1 max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={workerSearch}
                onChange={(e) => setWorkerSearch(e.target.value)}
                placeholder="Search worker by name, ID, station..."
                className="w-full pl-9 pr-3 py-1.5 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-0.5 bg-slate-100 rounded-xl border border-slate-200 text-xs">
              {(['All', 'Pending Verification', 'Verified', 'Rejected'] as const).map((st) => (
                <button
                  key={st}
                  onClick={() => setWorkerStatusFilter(st)}
                  className={`px-2.5 py-1 rounded-lg font-bold transition cursor-pointer ${
                    workerStatusFilter === st ? 'bg-blue-600 text-white' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white/95 rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold text-[10px]">
                  <tr>
                    <th className="py-3 px-4">Photo</th>
                    <th className="py-3 px-4">Worker ID &amp; Name</th>
                    <th className="py-3 px-4">Skill / Station</th>
                    <th className="py-3 px-4">Duty</th>
                    <th className="py-3 px-4">Verification</th>
                    <th className="py-3 px-4">Officer Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredWorkers.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="text-center py-8 text-slate-500">
                        No workers match your filter.
                      </td>
                    </tr>
                  ) : (
                    filteredWorkers.map((w) => {
                      const workerPhoto = w.verificationPhoto || w.profileImage || getWorkerSkillImage(w.skillCategory);
                      return (
                        <tr key={w.id} className="hover:bg-blue-50/40 transition">
                          <td className="py-3 px-4">
                            <button
                              type="button"
                              onClick={() =>
                                setPreviewWorkerPhoto({
                                  name: w.fullName,
                                  workerId: w.workerId,
                                  photo: workerPhoto,
                                  skill: w.skillCategory,
                                  station: `${w.stationName} (${w.stationCode})`,
                                })
                              }
                              className="relative group cursor-pointer block"
                              title="Inspect verification photo"
                            >
                              <img
                                src={workerPhoto}
                                alt={w.fullName}
                                className="w-11 h-11 rounded-xl object-cover border border-slate-300 group-hover:border-blue-500"
                              />
                            </button>
                          </td>

                          <td className="py-3 px-4">
                            <span className="font-mono text-xs font-bold text-blue-700 block tabular-nums">{w.workerId}</span>
                            <strong className="text-slate-900">{w.fullName}</strong>
                            <span className="text-[11px] text-slate-500 block">{w.mobile}</span>
                          </td>

                          <td className="py-3 px-4">
                            <strong className="text-slate-900 block">{w.skillCategory}</strong>
                            <span className="text-[11px] text-slate-600">
                              {w.stationName} ({w.stationCode})
                            </span>
                          </td>

                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              w.availability === 'Available'
                                ? 'bg-emerald-100 text-emerald-800'
                                : w.availability === 'Busy'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-slate-100 text-slate-600'
                            }`}>
                              {w.availability}
                            </span>
                          </td>

                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                              w.verificationStatus === 'Verified'
                                ? 'bg-emerald-100 text-emerald-800'
                                : w.verificationStatus === 'Pending Verification'
                                ? 'bg-amber-100 text-amber-800'
                                : 'bg-rose-100 text-rose-800'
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
                                  className="px-2.5 py-1 border border-rose-300 text-rose-700 hover:bg-rose-50 text-[11px] font-bold rounded-lg cursor-pointer transition"
                                >
                                  Reject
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

      {/* TAB 3: REGISTERED PASSENGERS */}
      {adminTab === 'passengers' && (
        <div className="bg-white/95 rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 uppercase font-bold text-[10px]">
                <tr>
                  <th className="py-3 px-4">ID</th>
                  <th className="py-3 px-4">Full Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Mobile</th>
                  <th className="py-3 px-4">Role</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-blue-50/40 transition">
                    <td className="py-3 px-4 font-mono font-bold text-slate-500 tabular-nums">#{u.id}</td>
                    <td className="py-3 px-4 font-bold text-slate-900">{u.fullName}</td>
                    <td className="py-3 px-4 text-slate-600">{u.email}</td>
                    <td className="py-3 px-4 font-mono text-slate-700 tabular-nums">{u.mobile}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        u.isAdmin ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-100 text-slate-700'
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

      {/* MODAL: ASSIGN WORKER TO COMPLAINT */}
      {selectedComplaintForDispatch && (
        <div className="fixed inset-0 bg-slate-900/55 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 space-y-4 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <div className="flex items-center gap-2">
                <Send className="w-5 h-5 text-blue-600" />
                <h3 className="text-base font-black text-slate-900">
                  Assign Gig Worker to Grievance
                </h3>
              </div>
              <button
                onClick={() => setSelectedComplaintForDispatch(null)}
                className="text-slate-500 hover:text-slate-900 cursor-pointer p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs space-y-1.5 text-slate-700">
              <div>Grievance: <strong className="text-slate-900">#{selectedComplaintForDispatch.complaintId}</strong> ({selectedComplaintForDispatch.category})</div>
              <div>Train / Coach: <strong className="text-slate-900">{selectedComplaintForDispatch.trainNumber} · {selectedComplaintForDispatch.location || 'Coach B3'}</strong></div>
              <div>Passenger: <strong className="text-slate-900">{selectedComplaintForDispatch.passengerName}</strong> ({selectedComplaintForDispatch.passengerMobile})</div>
              <p className="text-slate-600 italic bg-white p-2 rounded-lg border border-slate-200">
                "{selectedComplaintForDispatch.description}"
              </p>
            </div>

            {selectedComplaintForDispatch.aiAnalysis && (
              <div className="p-3 bg-blue-50 border border-blue-200 rounded-xl text-xs space-y-1">
                <div className="flex items-center gap-1 text-blue-800 font-black text-[11px]">
                  <Sparkles className="w-3.5 h-3.5 text-blue-600" />
                  <span>Recommended Role: {selectedComplaintForDispatch.aiAnalysis.recommendedRole}</span>
                </div>
              </div>
            )}

            <div>
              <label htmlFor="admin-dispatch-worker" className="block text-xs font-bold text-slate-700 mb-1">
                Select Verified Gig Worker:
              </label>
              <select
                id="admin-dispatch-worker"
                value={selectedWorkerIdForDispatch}
                onChange={(e) => setSelectedWorkerIdForDispatch(e.target.value)}
                className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="">-- Choose verified worker --</option>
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
              <label htmlFor="admin-dispatch-notes" className="block text-xs font-bold text-slate-700 mb-1">
                Dispatch Instructions (Optional):
              </label>
              <textarea
                id="admin-dispatch-notes"
                rows={2}
                value={dispatchInstructions}
                onChange={(e) => setDispatchInstructions(e.target.value)}
                placeholder="Notes for assigned worker..."
                className="w-full text-xs p-2.5 bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSelectedComplaintForDispatch(null)}
                className="flex-1 py-2.5 border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-bold rounded-xl cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={!selectedWorkerIdForDispatch || isDispatching}
                onClick={handleDispatch}
                className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-xl transition cursor-pointer disabled:opacity-60 flex items-center justify-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isDispatching ? 'Assigning...' : 'Confirm Dispatch'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: WORKER VERIFICATION PHOTO ZOOM */}
      {previewWorkerPhoto && (
        <div className="fixed inset-0 bg-slate-900/55 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-2 border-b border-slate-200">
              <div>
                <h3 className="text-base font-black text-slate-900">{previewWorkerPhoto.name}</h3>
                <p className="text-[11px] text-slate-600">{previewWorkerPhoto.workerId} · {previewWorkerPhoto.station}</p>
              </div>
              <button onClick={() => setPreviewWorkerPhoto(null)} className="text-slate-500 hover:text-slate-900 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <img
              src={previewWorkerPhoto.photo}
              alt={previewWorkerPhoto.name}
              className="w-full h-64 object-cover rounded-2xl border border-slate-200"
            />
            <div className="text-xs font-bold text-blue-700">{previewWorkerPhoto.skill}</div>
            <button
              onClick={() => setPreviewWorkerPhoto(null)}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* MODAL: RESOLUTION PROOF AUDIT */}
      {inspectPhotoModal && (
        <div className="fixed inset-0 bg-slate-900/55 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-3xl max-w-xl w-full p-6 space-y-4 border border-slate-200 shadow-xl">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="text-base font-black text-slate-900">Resolution Evidence</h3>
              <button onClick={() => setInspectPhotoModal(null)} className="text-slate-500 hover:text-slate-900 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <span className="text-[10px] font-bold text-slate-500 block uppercase mb-1">Before</span>
                {inspectPhotoModal.before ? (
                  <img src={inspectPhotoModal.before} alt="Before" className="w-full h-40 object-cover rounded-xl border border-slate-200" />
                ) : (
                  <div className="w-full h-40 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-xs text-slate-400">
                    No image
                  </div>
                )}
              </div>

              <div>
                <span className="text-[10px] font-bold text-emerald-700 block uppercase mb-1">After Resolution</span>
                {inspectPhotoModal.after ? (
                  <img src={inspectPhotoModal.after} alt="After" className="w-full h-40 object-cover rounded-xl border-2 border-emerald-500" />
                ) : (
                  <div className="w-full h-40 rounded-xl border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-xs text-slate-400">
                    Pending
                  </div>
                )}
              </div>
            </div>

            {inspectPhotoModal.notes && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-700">
                <strong className="text-slate-900">Action:</strong> {inspectPhotoModal.notes}
              </div>
            )}

            <button
              onClick={() => setInspectPhotoModal(null)}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl cursor-pointer transition"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
