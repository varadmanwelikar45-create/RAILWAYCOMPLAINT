import React, { useState } from 'react';
import { User, Worker, WorkerSkillCategory, ViewMode } from '../types';
import {
  WORKER_SKILL_CATEGORIES,
  RAILWAY_STATIONS,
  SKILLS_BY_CATEGORY as CATEGORY_SKILL_MAP,
} from '../data/mockData';
import { getWorkerSkillImage } from '../data/serviceVisuals';
import {
  Briefcase,
  Train,
  Users,
  ShieldCheck,
  Check,
  AlertCircle,
  CheckCircle2,
  FileText,
  Eye,
  X,
  Sparkles,
  ArrowLeft,
  Search,
} from 'lucide-react';

interface BookWorkerSectionProps {
  currentUser: User;
  allWorkers: Worker[];
  onSubmitRequest: (bookingData: any) => Promise<{ success: boolean; message: string; bookingId?: string; requestId?: string }> | any;
  onNavigate: (view: ViewMode) => void;
  onSuccessRedirect?: () => void;
  onBack?: () => void;
  initialWorker?: Worker | null;
  initialCategory?: WorkerSkillCategory | null;
}

export const BookWorkerSection: React.FC<BookWorkerSectionProps> = ({
  currentUser,
  allWorkers,
  onSubmitRequest,
  onNavigate,
  onSuccessRedirect,
  onBack,
  initialWorker,
  initialCategory,
}) => {
  const [serviceCategory, setServiceCategory] = useState<WorkerSkillCategory>(
    initialCategory || (initialWorker?.skillCategory as WorkerSkillCategory) || WORKER_SKILL_CATEGORIES[0]
  );
  const [selectedSkill, setSelectedSkill] = useState<string>(initialWorker?.skills?.[0] || '');
  const [stationCode, setStationCode] = useState<string>(initialWorker?.stationCode || RAILWAY_STATIONS[0].code);
  const [trainNumber, setTrainNumber] = useState<string>('12259');
  const [trainName, setTrainName] = useState<string>('Sealdah Bikaner Duronto Express');
  const [expectedArrivalTime, setExpectedArrivalTime] = useState<string>('16:45 PM');
  const [coachNumber, setCoachNumber] = useState<string>('B3');
  const [seatNumber, setSeatNumber] = useState<string>('Berth 24');
  const [description, setDescription] = useState<string>('');
  const [selectedWorkerId, setSelectedWorkerId] = useState<number | null>(initialWorker ? initialWorker.id : null);
  const [workerSearchTerm, setWorkerSearchTerm] = useState<string>('');
  const [showAllWorkers, setShowAllWorkers] = useState<boolean>(false);

  React.useEffect(() => {
    if (initialWorker) {
      if (initialWorker.skillCategory) {
        setServiceCategory(initialWorker.skillCategory as WorkerSkillCategory);
      }
      if (initialWorker.skills?.[0]) {
        setSelectedSkill(initialWorker.skills[0]);
      }
      if (initialWorker.stationCode) {
        setStationCode(initialWorker.stationCode);
      }
      setSelectedWorkerId(initialWorker.id);
    } else if (initialCategory) {
      setServiceCategory(initialCategory);
    }
  }, [initialWorker, initialCategory]);

  const [inspectedWorker, setInspectedWorker] = useState<Worker | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingConfirmedSuccess, setBookingConfirmedSuccess] = useState<string | null>(null);

  const selectedStation = RAILWAY_STATIONS.find((s) => s.code === stationCode) || RAILWAY_STATIONS[0];
  const availableSkills = CATEGORY_SKILL_MAP[serviceCategory] || [];
  const categoryImage = getWorkerSkillImage(serviceCategory);

  const eligibleStationWorkers = React.useMemo(() => {
    return allWorkers.filter((w) => {
      if (w.verificationStatus === 'Rejected' || w.verificationStatus === 'Suspended') return false;
      if (selectedWorkerId && w.id === selectedWorkerId) return true;

      if (workerSearchTerm.trim()) {
        const q = workerSearchTerm.toLowerCase().trim();
        const qDigits = q.replace(/\D/g, '');
        const inName = (w.fullName || '').toLowerCase().includes(q);
        const inId = (w.workerId || '').toLowerCase().includes(q) || (w.workerId || '').toLowerCase().replace('-', '').includes(q.replace('-', ''));
        const inMobile = qDigits.length >= 3 && (w.mobile || '').replace(/\D/g, '').includes(qDigits);
        const inBio = (w.bio || '').toLowerCase().includes(q);
        const inHeadline = (w.headline || '').toLowerCase().includes(q);
        const inCategory = (w.skillCategory || '').toLowerCase().includes(q);
        const inStation = (w.stationName || '').toLowerCase().includes(q) || (w.stationCode || '').toLowerCase().includes(q);
        const inSkills = Array.isArray(w.skills) && w.skills.some((sk) => sk.toLowerCase().includes(q));

        return inName || inId || inMobile || inBio || inHeadline || inCategory || inStation || inSkills;
      }

      if (showAllWorkers) return true;

      const catMatches =
        w.skillCategory.toLowerCase().trim() === serviceCategory.toLowerCase().trim() ||
        Boolean((w as any).serviceCategories?.some((c: string) => c.toLowerCase().trim() === serviceCategory.toLowerCase().trim()));
      if (!catMatches) return false;

      const servesStation =
        w.stationCode === stationCode ||
        (w.stationCodes && w.stationCodes.includes(stationCode));
      if (!servesStation) return false;

      return true;
    });
  }, [allWorkers, selectedWorkerId, workerSearchTerm, showAllWorkers, serviceCategory, stationCode]);

  const selectedWorker = selectedWorkerId
    ? allWorkers.find((w) => w.id === selectedWorkerId) || null
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBookingConfirmedSuccess(null);

    if (!trainNumber.trim()) {
      setError('Please provide your Train Number.');
      return;
    }

    if (!description.trim()) {
      setError('Please provide a brief description of the assistance or repair required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await onSubmitRequest({
        passengerId: currentUser?.id,
        passengerName: currentUser?.fullName,
        passengerEmail: currentUser?.email,
        passengerMobile: currentUser?.mobile,
        serviceCategory,
        requestedSkill: selectedSkill || undefined,
        stationCode: selectedStation.code,
        stationName: selectedStation.name,
        city: selectedStation.city,
        trainNumber: trainNumber.trim(),
        trainName: trainName.trim() || undefined,
        expectedArrivalTime: expectedArrivalTime.trim() || undefined,
        coachNumber: coachNumber.trim() || undefined,
        seatNumber: seatNumber.trim() || undefined,
        description: description.trim(),
        selectedWorkerId: selectedWorkerId || undefined,
        assignedWorkerId: selectedWorkerId || undefined,
      });

      if (res && res.success) {
        const confirmedId = res.bookingId || res.requestId || 'CONFIRMED';
        setBookingConfirmedSuccess(`Booking #${confirmedId} created successfully!`);
        setTimeout(() => {
          if (onSuccessRedirect) {
            onSuccessRedirect();
          } else {
            onNavigate('user-dashboard');
          }
        }, 1500);
      } else {
        setError(res?.message || 'Booking could not be processed. Please check details.');
      }
    } catch (err: any) {
      setError(err?.message || 'A network error occurred while booking worker.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      {/* Breadcrumb Header */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={onBack || (() => onNavigate('user-dashboard'))}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 bg-white/95 hover:bg-blue-50 hover:text-blue-700 px-3.5 py-2 rounded-xl border border-slate-200 shadow-xs transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-blue-600" />
          <span>Back</span>
        </button>

        <span className="text-xs text-slate-700 bg-white/95 px-3 py-1.5 rounded-xl border border-slate-200 shadow-xs">
          Booking as: <strong className="text-slate-900">{currentUser.fullName}</strong>
        </span>
      </div>

      <div className="bg-white/95 rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-xl">
        {/* Title & Service Visual */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-200 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-black rounded-md tracking-wider uppercase border border-blue-200">
                VYOM RATH WORKFORCE
              </span>
              <span className="text-xs text-slate-500 font-medium">On-Demand Station Support</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Book a Railway Service Worker
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Dispatch verified electricians, plumbers, pantry staff, or attendants to your coach halt.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 p-2.5 rounded-2xl border border-slate-200 shrink-0">
            <img
              src={categoryImage}
              alt={serviceCategory}
              className="w-20 h-14 object-cover rounded-xl border border-slate-200"
            />
            <div className="pr-2">
              <span className="text-[10px] font-bold uppercase text-blue-600 block">Selected Service</span>
              <span className="text-xs font-extrabold text-slate-900 block max-w-[160px] truncate">{serviceCategory}</span>
            </div>
          </div>
        </div>

        {/* Live Station Match Summary Banner */}
        <div
          className={`p-4 rounded-2xl border mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs ${
            eligibleStationWorkers.length > 0
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : 'bg-amber-50 border-amber-200 text-amber-900'
          }`}
        >
          <div className="flex items-center gap-2.5">
            {eligibleStationWorkers.length > 0 ? (
              <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            )}
            <div>
              <p className="font-bold text-slate-900">
                {eligibleStationWorkers.length > 0
                  ? `${eligibleStationWorkers.length} Verified Specialist(s) at ${selectedStation.name} (${selectedStation.code})`
                  : `No specialist matched at ${selectedStation.name} (${selectedStation.code}) for this filter`}
              </p>
              <p className="text-[11px] text-slate-600 mt-0.5">
                {eligibleStationWorkers.length > 0
                  ? 'Select a specialist below or broadcast to the station queue.'
                  : 'Switch station, click Show All Stations, or submit to the station queue.'}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-lg bg-white text-slate-800 border border-slate-200 shrink-0">
            {selectedStation.code} · {selectedStation.city}
          </span>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2.5 font-semibold">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {bookingConfirmedSuccess && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2.5 font-semibold">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{bookingConfirmedSuccess} Redirecting to your dashboard...</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          {/* STEP 1: Service Category & Specific Skill */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-200 pb-2">
              <Briefcase className="w-4 h-4 text-blue-600" />
              <span>Step 1: Service Category &amp; Skill</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="book-service-category" className="block text-xs font-bold text-slate-700 mb-1">
                  Service Category <span className="text-orange-600">*</span>
                </label>
                <select
                  id="book-service-category"
                  value={serviceCategory}
                  onChange={(e) => {
                    const cat = e.target.value as WorkerSkillCategory;
                    setServiceCategory(cat);
                    setSelectedSkill('');
                    setSelectedWorkerId(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600 font-semibold"
                >
                  {WORKER_SKILL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="book-specific-skill" className="block text-xs font-bold text-slate-700 mb-1">
                  Specific Skill (Optional)
                </label>
                <select
                  id="book-specific-skill"
                  value={selectedSkill}
                  onChange={(e) => setSelectedSkill(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">Any skill in {serviceCategory}</option>
                  {availableSkills.map((sk) => (
                    <option key={sk} value={sk}>
                      {sk}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* STEP 2: Train Journey & Meeting Station */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-200 pb-2">
              <Train className="w-4 h-4 text-blue-600" />
              <span>Step 2: Train &amp; Station Details</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label htmlFor="book-train-number" className="block text-xs font-bold text-slate-700 mb-1">
                  Train Number <span className="text-orange-600">*</span>
                </label>
                <input
                  id="book-train-number"
                  type="text"
                  required
                  value={trainNumber}
                  onChange={(e) => setTrainNumber(e.target.value)}
                  placeholder="e.g. 12259"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="book-train-name" className="block text-xs font-bold text-slate-700 mb-1">
                  Train Name
                </label>
                <input
                  id="book-train-name"
                  type="text"
                  value={trainName}
                  onChange={(e) => setTrainName(e.target.value)}
                  placeholder="e.g. Sealdah Bikaner Duronto"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="book-station-code" className="block text-xs font-bold text-slate-700 mb-1">
                  Upcoming Service Station <span className="text-orange-600">*</span>
                </label>
                <select
                  id="book-station-code"
                  value={stationCode}
                  onChange={(e) => {
                    setStationCode(e.target.value);
                    setSelectedWorkerId(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {RAILWAY_STATIONS.map((station) => (
                    <option key={station.code} value={station.code}>
                      {station.name} ({station.code}) - {station.city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="book-arrival-time" className="block text-xs font-bold text-slate-700 mb-1">
                  Expected Arrival Time
                </label>
                <input
                  id="book-arrival-time"
                  type="text"
                  value={expectedArrivalTime}
                  onChange={(e) => setExpectedArrivalTime(e.target.value)}
                  placeholder="e.g. 16:45 PM"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="book-coach-number" className="block text-xs font-bold text-slate-700 mb-1">
                  Coach Number
                </label>
                <input
                  id="book-coach-number"
                  type="text"
                  value={coachNumber}
                  onChange={(e) => setCoachNumber(e.target.value)}
                  placeholder="e.g. B3 or S4"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label htmlFor="book-seat-number" className="block text-xs font-bold text-slate-700 mb-1">
                  Seat / Berth Number
                </label>
                <input
                  id="book-seat-number"
                  type="text"
                  value={seatNumber}
                  onChange={(e) => setSeatNumber(e.target.value)}
                  placeholder="e.g. Berth 24"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          </div>

          {/* STEP 3: Select Matching Worker */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-slate-200 pb-2">
              <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-blue-600" />
                <span>Step 3: Select Verified Specialist</span>
              </h3>
              <span className="text-[11px] text-slate-500">
                {workerSearchTerm
                  ? `Matching "${workerSearchTerm}" (${eligibleStationWorkers.length})`
                  : showAllWorkers
                  ? `Showing all stations (${eligibleStationWorkers.length})`
                  : `Showing workers at ${selectedStation.name}`}
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={workerSearchTerm}
                  onChange={(e) => setWorkerSearchTerm(e.target.value)}
                  placeholder="Search worker by name, ID (WRK-108), or phone..."
                  className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium"
                />
                {workerSearchTerm && (
                  <button
                    type="button"
                    onClick={() => setWorkerSearchTerm('')}
                    className="absolute right-2.5 top-2 text-xs text-slate-500 hover:text-slate-900 cursor-pointer font-bold"
                  >
                    ×
                  </button>
                )}
              </div>
              <button
                type="button"
                onClick={() => setShowAllWorkers(!showAllWorkers)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition cursor-pointer whitespace-nowrap ${
                  showAllWorkers
                    ? 'bg-blue-600 text-white border-blue-600'
                    : 'bg-slate-50 text-slate-700 border-slate-300 hover:border-blue-400'
                }`}
              >
                {showAllWorkers ? '✓ Showing All Stations' : 'Show All Stations'}
              </button>
            </div>

            {eligibleStationWorkers.length === 0 ? (
              <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center mx-auto border border-blue-200">
                  <Users className="w-6 h-6 text-blue-600" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-900">No Specialist Found at {selectedStation.name}</h4>
                  <p className="text-xs text-slate-600 max-w-lg mx-auto mt-1">
                    Submit to Open Dispatch to notify on-duty station staff immediately.
                  </p>
                </div>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setSelectedWorkerId(null)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                      selectedWorkerId === null
                        ? 'bg-blue-600 text-white font-black border-blue-600'
                        : 'bg-white text-slate-700 border-slate-300 hover:border-blue-500'
                    }`}
                  >
                    {selectedWorkerId === null ? '✓ Open Dispatch Selected' : 'Choose Open Dispatch'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div
                  onClick={() => setSelectedWorkerId(null)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                    selectedWorkerId === null
                      ? 'bg-blue-50 border-blue-500 shadow-xs ring-1 ring-blue-500/30'
                      : 'bg-slate-50 border-slate-200 hover:border-blue-300'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selectedWorkerId === null ? 'border-blue-600 bg-blue-600' : 'border-slate-400 bg-white'
                      }`}
                    >
                      {selectedWorkerId === null && <Check className="w-3 h-3 text-white font-black" />}
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-slate-900 flex flex-wrap items-center gap-2">
                        <span>Broadcast to Any Station Specialist</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-600 text-white">
                          Fastest Response
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 mt-0.5">
                        Alerts all {eligibleStationWorkers.length} specialists at {selectedStation.name}.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  {eligibleStationWorkers.map((worker) => {
                    const isSelected = selectedWorkerId === worker.id;
                    const isAvailable = worker.availability === 'Available';
                    const workerAvatar = worker.verificationPhoto || worker.profileImage;

                    return (
                      <div
                        key={worker.id}
                        className={`rounded-2xl border p-5 transition-all flex flex-col justify-between ${
                          isSelected
                            ? 'bg-blue-50/70 border-blue-500 shadow-sm ring-1 ring-blue-500/30'
                            : 'bg-white border-slate-200 hover:border-blue-300 shadow-xs'
                        }`}
                      >
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              {workerAvatar ? (
                                <img
                                  src={workerAvatar}
                                  alt={worker.fullName}
                                  className="w-10 h-10 rounded-xl object-cover border border-blue-200 shrink-0"
                                />
                              ) : (
                                <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center text-sm shadow-xs shrink-0">
                                  {worker.fullName.charAt(0)}
                                </div>
                              )}
                              <div>
                                <h4 className="text-xs font-extrabold text-slate-900">{worker.fullName}</h4>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                                    <ShieldCheck className="w-3 h-3 text-blue-600" />
                                    Verified
                                  </span>
                                  <span className="text-[10px] text-slate-500 font-mono tabular-nums">
                                    {worker.workerId}
                                  </span>
                                </div>
                              </div>
                            </div>

                            <span
                              className={`px-2 py-0.5 text-[10px] font-bold rounded-full border shrink-0 ${
                                isAvailable
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-amber-50 text-amber-700 border-amber-200'
                              }`}
                            >
                              {worker.availability}
                            </span>
                          </div>

                          <div>
                            <p className="text-xs font-semibold text-slate-800">
                              {worker.headline || worker.skillCategory}
                            </p>
                            <p className="text-[11px] text-slate-500 mt-0.5 line-clamp-2">
                              {worker.bio || `Specialist with ${worker.experienceYears || 3}+ years experience.`}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-slate-600 pt-1.5">
                              <span className="font-bold text-slate-800 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded">
                                📍 {worker.stationName || worker.stationCode}
                              </span>
                              <span className="font-medium text-slate-600 bg-slate-50 border border-slate-200 px-1.5 py-0.5 rounded">
                                {worker.skillCategory}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {(worker.skills || [worker.skillCategory]).slice(0, 3).map((sk, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 text-[10px] font-medium rounded-md bg-slate-100 border border-slate-200 text-slate-700 truncate max-w-[200px]"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setInspectedWorker(worker);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-600 hover:text-blue-700 px-2.5 py-1.5 rounded-lg hover:bg-slate-100 transition cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-600" />
                            <span>View Profile</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setSelectedWorkerId(worker.id);
                              if (worker.stationCode && worker.stationCode !== stationCode) {
                                setStationCode(worker.stationCode);
                              }
                              if (worker.skillCategory && worker.skillCategory !== serviceCategory) {
                                setServiceCategory(worker.skillCategory as WorkerSkillCategory);
                              }
                            }}
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs ${
                              isSelected
                                ? 'bg-blue-600 text-white font-black border border-blue-600'
                                : 'bg-white hover:bg-blue-50 hover:border-blue-400 text-slate-800 border border-slate-300'
                            }`}
                          >
                            {isSelected ? (
                              <>
                                <Check className="w-3.5 h-3.5" />
                                <span>Selected</span>
                              </>
                            ) : (
                              <span>Select Specialist</span>
                            )}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* STEP 4: Problem Description */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5 border-b border-slate-200 pb-2">
              <FileText className="w-4 h-4 text-blue-600" />
              <span>Step 4: Issue Details</span>
            </h3>

            <div>
              <label htmlFor="book-description" className="block text-xs font-bold text-slate-700 mb-1">
                Describe Problem &amp; Seat Location <span className="text-orange-600">*</span>
              </label>
              <textarea
                id="book-description"
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Charging socket not working near seat 42 in coach B3."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          {/* STEP 5: Review Summary */}
          <div className="bg-slate-50 p-5 rounded-2xl border border-slate-200 space-y-3">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Step 5: Booking Summary
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 font-bold block uppercase">Specialist</span>
                <span className="font-extrabold text-slate-900 text-xs truncate block mt-0.5">
                  {selectedWorker ? selectedWorker.fullName : 'Station Queue'}
                </span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 font-bold block uppercase">Station</span>
                <span className="font-extrabold text-slate-900 text-xs truncate block mt-0.5">
                  {selectedStation.name} ({selectedStation.code})
                </span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 font-bold block uppercase">Train &amp; Coach</span>
                <span className="font-extrabold text-slate-900 text-xs truncate block mt-0.5 tabular-nums">
                  {trainNumber || 'N/A'} {coachNumber ? `· ${coachNumber}` : ''}
                </span>
              </div>
              <div className="p-3 bg-white rounded-xl border border-slate-200">
                <span className="text-[10px] text-slate-500 font-bold block uppercase">Category</span>
                <span className="font-extrabold text-slate-900 text-xs truncate block mt-0.5">
                  {serviceCategory}
                </span>
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className={`w-full py-4 px-6 bg-gradient-to-r from-blue-600 to-orange-600 hover:from-blue-700 hover:to-orange-700 text-white font-black text-sm rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 cursor-pointer ${
              submitting ? 'opacity-70 cursor-not-allowed' : ''
            }`}
          >
            <Sparkles className="w-4 h-4 text-white" />
            <span>
              {submitting
                ? 'Dispatching Specialist...'
                : selectedWorker
                ? `Confirm Booking with ${selectedWorker.fullName}`
                : 'Confirm & Dispatch Booking'}
            </span>
          </button>
        </form>
      </div>

      {/* Worker Profile Inspection Modal */}
      {inspectedWorker && (
        <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full border border-slate-200 shadow-2xl overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-6 relative">
              <button
                onClick={() => setInspectedWorker(null)}
                className="absolute top-5 right-5 text-white/80 hover:text-white p-1.5 rounded-lg hover:bg-white/15 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-3">
                {inspectedWorker.verificationPhoto || inspectedWorker.profileImage ? (
                  <img
                    src={inspectedWorker.verificationPhoto || inspectedWorker.profileImage}
                    alt={inspectedWorker.fullName}
                    className="w-14 h-14 rounded-2xl object-cover border-2 border-white shadow-sm"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-white text-blue-700 font-black flex items-center justify-center text-lg shadow-sm">
                    {inspectedWorker.fullName.charAt(0)}
                  </div>
                )}
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    {inspectedWorker.fullName}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-100">
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
                      Verified Railway Specialist
                    </span>
                    <span className="text-[10px] text-blue-200 font-mono tabular-nums">
                      ID: {inspectedWorker.workerId}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs max-h-[70vh] overflow-y-auto">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Headline
                </span>
                <p className="font-bold text-sm text-slate-900 mt-0.5">
                  {inspectedWorker.headline || inspectedWorker.skillCategory}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">
                  Biography
                </span>
                <p className="text-slate-600 leading-relaxed mt-1">
                  {inspectedWorker.bio || 'Verified Indian Railways technician.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-200">
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Experience</span>
                  <p className="font-extrabold text-slate-900 tabular-nums">
                    {inspectedWorker.experienceYears || 3}+ Years
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase block">Jobs Completed</span>
                  <p className="font-extrabold text-slate-900 tabular-nums">
                    {inspectedWorker.totalJobsCompleted || 0} Calls
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">
                  Stations Served
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(inspectedWorker.stationCodes || [inspectedWorker.stationCode]).map((sc) => (
                    <span
                      key={sc}
                      className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200"
                    >
                      {sc}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase block mb-1.5">
                  Verified Skills
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(inspectedWorker.skills || [inspectedWorker.skillCategory]).map((sk, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded text-[11px] font-medium bg-slate-100 text-slate-800 border border-slate-200"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-slate-200">
                <span className="text-[10px] font-bold text-slate-500 uppercase block">Verification</span>
                <p className="text-[11px] text-slate-700 font-medium mt-0.5">
                  {inspectedWorker.qualifications || 'Divisional HQ Verified'}
                </p>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setInspectedWorker(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedWorkerId(inspectedWorker.id);
                  setInspectedWorker(null);
                }}
                className="px-5 py-2 rounded-xl text-xs font-black bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition cursor-pointer"
              >
                Select {inspectedWorker.fullName}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
