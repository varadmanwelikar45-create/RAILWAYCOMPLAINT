import React, { useState } from 'react';
import { User, Worker, WorkerSkillCategory, ViewMode } from '../types';
import { 
  WORKER_SKILL_CATEGORIES, 
  RAILWAY_STATIONS, 
  SKILLS_BY_CATEGORY as CATEGORY_SKILL_MAP 
} from '../data/mockData';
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
  Search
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
  // Form State initialized with optional preselected worker or category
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

  // Sync state if initialWorker or initialCategory changes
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

  // Modal / Preview state
  const [inspectedWorker, setInspectedWorker] = useState<Worker | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingConfirmedSuccess, setBookingConfirmedSuccess] = useState<string | null>(null);

  // Selected Station Details
  const selectedStation = RAILWAY_STATIONS.find((s) => s.code === stationCode) || RAILWAY_STATIONS[0];

  // Available skills in the selected category
  const availableSkills = CATEGORY_SKILL_MAP[serviceCategory] || [];

  // Filter verified, eligible workers stationed at the selected station or matched by search/all
  const eligibleStationWorkers = React.useMemo(() => {
    return allWorkers.filter((w) => {
      // Exclude only explicitly rejected or suspended
      if (w.verificationStatus === 'Rejected' || w.verificationStatus === 'Suspended') return false;

      // Always include currently selected worker so user sees their chosen worker
      if (selectedWorkerId && w.id === selectedWorkerId) return true;

      // When searching by name, ID, or phone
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

      // If user toggles show all workers
      if (showAllWorkers) return true;

      // Category matching
      const catMatches =
        w.skillCategory.toLowerCase().trim() === serviceCategory.toLowerCase().trim() ||
        Boolean((w as any).serviceCategories?.some((c: string) => c.toLowerCase().trim() === serviceCategory.toLowerCase().trim()));
      if (!catMatches) return false;

      // Station matching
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
          className="inline-flex items-center gap-2 text-xs font-bold text-zinc-300 hover:text-blue-400 transition cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4 text-blue-400" />
          <span>Back</span>
        </button>

        <span className="text-xs text-zinc-400">
          Booking as: <strong className="text-white">{currentUser.fullName}</strong>
        </span>
      </div>

      <div className="bg-[#111114] rounded-3xl border border-zinc-800 p-6 sm:p-8 shadow-2xl">
        
        {/* Title */}
        <div className="flex items-center gap-2 mb-2">
          <span className="px-2.5 py-0.5 bg-blue-950/60 text-blue-300 text-[10px] font-black rounded-md tracking-wider uppercase border border-blue-800/60">
            VYOM RATH WORKFORCE
          </span>
          <span className="text-xs text-zinc-400 font-medium">Verified On-Demand Railway Assistance</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
          Find &amp; Book a Railway Service Worker
        </h1>
        <p className="text-xs text-zinc-400 mt-1 mb-6">
          Connect with verified electricians, coach plumbers, housekeeping attendants, and mechanics stationed along your route to meet your coach during station stops.
        </p>

        {/* Live Station Match Summary Banner */}
        <div className={`p-4 rounded-2xl border mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs ${
          eligibleStationWorkers.length > 0
            ? 'bg-emerald-950/30 border-emerald-700/50 text-emerald-200'
            : 'bg-[#18181D] border-zinc-800 text-zinc-300'
        }`}>
          <div className="flex items-center gap-2.5">
            {eligibleStationWorkers.length > 0 ? (
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
            )}
            <div>
              <p className="font-bold text-white">
                {eligibleStationWorkers.length > 0
                  ? `${eligibleStationWorkers.length} Verified Specialist(s) Stationed at ${selectedStation.name} (${selectedStation.code})`
                  : `No verified workers currently stationed at ${selectedStation.name} (${selectedStation.code}) for "${serviceCategory}"`}
              </p>
              <p className="text-[11px] text-zinc-400 mt-0.5">
                {eligibleStationWorkers.length > 0
                  ? `Select a specific specialist below or dispatch to the first available technician.`
                  : `You can change the upcoming station to the next junction on your route, or dispatch to the station general queue.`}
              </p>
            </div>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-1 rounded bg-[#18181D] text-zinc-200 border border-zinc-700 shrink-0">
            {selectedStation.code} · {selectedStation.city}
          </span>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-950/60 border border-red-700/60 text-red-200 text-xs flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {bookingConfirmedSuccess && (
          <div className="mb-6 p-4 rounded-xl bg-emerald-950/50 border border-emerald-700/60 text-emerald-300 text-xs flex items-center gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{bookingConfirmedSuccess} Redirecting to your dashboard...</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-8">
          
          {/* STEP 1: Service Category & Specific Skill */}
          <div className="space-y-4">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-zinc-800 pb-2">
              <Briefcase className="w-4 h-4 text-blue-400" />
              <span>Step 1: Service Category &amp; Required Skill</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="book-service-category" className="block text-xs font-bold text-zinc-200 mb-1">
                  Service Category <span className="text-red-500">*</span>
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
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-600"
                >
                  {WORKER_SKILL_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="book-specific-skill" className="block text-xs font-bold text-zinc-200 mb-1">
                  Specific Skill Required (Optional)
                </label>
                <select
                  id="book-specific-skill"
                  value={selectedSkill}
                  onChange={(e) => setSelectedSkill(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-600"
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
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-zinc-800 pb-2">
              <Train className="w-4 h-4 text-blue-400" />
              <span>Step 2: Train Journey &amp; Meeting Station</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label htmlFor="book-train-number" className="block text-xs font-bold text-zinc-200 mb-1">
                  Train Number <span className="text-red-500">*</span>
                </label>
                <input
                  id="book-train-number"
                  type="text"
                  required
                  value={trainNumber}
                  onChange={(e) => setTrainNumber(e.target.value)}
                  placeholder="e.g. 12259"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600 font-mono tabular-nums"
                />
              </div>

              <div>
                <label htmlFor="book-train-name" className="block text-xs font-bold text-zinc-200 mb-1">
                  Train Name
                </label>
                <input
                  id="book-train-name"
                  type="text"
                  value={trainName}
                  onChange={(e) => setTrainName(e.target.value)}
                  placeholder="e.g. Sealdah Bikaner Duronto"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>

              <div>
                <label htmlFor="book-station-code" className="block text-xs font-bold text-zinc-200 mb-1">
                  Upcoming Service Station <span className="text-red-500">*</span>
                </label>
                <select
                  id="book-station-code"
                  value={stationCode}
                  onChange={(e) => {
                    setStationCode(e.target.value);
                    setSelectedWorkerId(null);
                  }}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 focus:outline-none focus:ring-2 focus:ring-red-600"
                >
                  {RAILWAY_STATIONS.map((station) => (
                    <option key={station.code} value={station.code}>
                      {station.name} ({station.code}) - {station.city}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="book-arrival-time" className="block text-xs font-bold text-zinc-200 mb-1">
                  Expected Arrival Time
                </label>
                <input
                  id="book-arrival-time"
                  type="text"
                  value={expectedArrivalTime}
                  onChange={(e) => setExpectedArrivalTime(e.target.value)}
                  placeholder="e.g. 16:45 PM / In 45 mins"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>

              <div>
                <label htmlFor="book-coach-number" className="block text-xs font-bold text-zinc-200 mb-1">
                  Coach Number
                </label>
                <input
                  id="book-coach-number"
                  type="text"
                  value={coachNumber}
                  onChange={(e) => setCoachNumber(e.target.value)}
                  placeholder="e.g. B3 or S4"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>

              <div>
                <label htmlFor="book-seat-number" className="block text-xs font-bold text-zinc-200 mb-1">
                  Seat / Berth Number
                </label>
                <input
                  id="book-seat-number"
                  type="text"
                  value={seatNumber}
                  onChange={(e) => setSeatNumber(e.target.value)}
                  placeholder="e.g. Berth 42 (Upper)"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600"
                />
              </div>
            </div>
          </div>

          {/* STEP 3: Select Matching Worker (Direct Selection) */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 border-b border-zinc-800 pb-2">
              <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                <Users className="w-4 h-4 text-blue-400" />
                <span>Step 3: Discover &amp; Select Verified Specialist</span>
              </h3>
              <span className="text-[11px] text-zinc-400">
                {workerSearchTerm
                  ? `Search results for "${workerSearchTerm}" (${eligibleStationWorkers.length} matching)`
                  : showAllWorkers
                  ? `Showing all verified specialists across all railway stations (${eligibleStationWorkers.length})`
                  : `Showing verified workers at ${selectedStation.name}`}
              </span>
            </div>

            {/* Quick Search & Broad Station Filter in Step 3 */}
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={workerSearchTerm}
                  onChange={(e) => setWorkerSearchTerm(e.target.value)}
                  placeholder="Find specific worker by name, ID (e.g. WRK-108), or phone..."
                  className="w-full pl-9 pr-8 py-2 text-xs rounded-xl border border-zinc-700 bg-[#18181D] text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium"
                />
                {workerSearchTerm && (
                  <button
                    type="button"
                    onClick={() => setWorkerSearchTerm('')}
                    className="absolute right-2.5 top-2 text-xs text-zinc-400 hover:text-white cursor-pointer font-bold"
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
                    : 'bg-[#18181D] text-zinc-200 border-zinc-700 hover:border-blue-500/60'
                }`}
              >
                {showAllWorkers ? '✓ Showing All Stations' : 'Show All Stations'}
              </button>
            </div>

            {eligibleStationWorkers.length === 0 ? (
              <div className="p-6 rounded-2xl bg-[#18181D] border border-zinc-800 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-blue-950/60 text-blue-400 flex items-center justify-center mx-auto border border-blue-800/60">
                  <Users className="w-6 h-6 text-blue-400" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">No Verified Specialist Found at {selectedStation.name}</h4>
                  <p className="text-xs text-zinc-400 max-w-lg mx-auto mt-1 leading-relaxed">
                    You can still submit an open dispatch request to be queued for on-duty station attendants, or change the service station to an upcoming major junction.
                  </p>
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedWorkerId(null)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition border cursor-pointer ${
                      selectedWorkerId === null
                        ? 'bg-blue-600 text-white font-black border-blue-600'
                        : 'bg-[#111114] text-zinc-200 border-zinc-700 hover:border-blue-500/60'
                    }`}
                  >
                    {selectedWorkerId === null ? '✓ Open Dispatch Mode Selected' : 'Choose Open Dispatch'}
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {/* Default option: Open Station Broadcast */}
                <div
                  onClick={() => setSelectedWorkerId(null)}
                  className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-center justify-between ${
                    selectedWorkerId === null
                      ? 'bg-[#0B162C] border-blue-500 shadow-sm ring-1 ring-blue-500/40'
                      : 'bg-[#18181D] border-zinc-800 hover:border-blue-500/50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                      selectedWorkerId === null ? 'border-blue-400 bg-blue-600' : 'border-zinc-600 bg-[#111114]'
                    }`}>
                      {selectedWorkerId === null && <Check className="w-3 h-3 text-white font-black" />}
                    </div>
                    <div>
                      <div className="text-xs font-extrabold text-white flex flex-wrap items-center gap-2">
                        <span>Broadcast to Any Available Station Specialist</span>
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-blue-600 text-white">
                          Fastest Response
                        </span>
                      </div>
                      <p className="text-[11px] text-zinc-400 mt-0.5">
                        Dispatches to all {eligibleStationWorkers.length} verified specialists at {selectedStation.name}. First available technician accepts immediately.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Worker Cards Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-1">
                  {eligibleStationWorkers.map((worker) => {
                    const isSelected = selectedWorkerId === worker.id;
                    const isAvailable = worker.availability === 'Available';

                    return (
                      <div
                        key={worker.id}
                        className={`rounded-2xl border p-5 transition-all flex flex-col justify-between ${
                          isSelected
                            ? 'bg-[#0B162C] border-blue-500 shadow-sm ring-1 ring-blue-500/40'
                            : 'bg-[#18181D] border-zinc-800 hover:border-blue-500/50 shadow-sm'
                        }`}
                      >
                        <div className="space-y-3">
                          {/* Top Row: Worker Name & Verification Badge */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center text-sm shadow-sm border border-blue-500 shrink-0">
                                {worker.fullName.charAt(0)}
                              </div>
                              <div>
                                <h4 className="text-xs font-extrabold text-white">
                                  {worker.fullName}
                                </h4>
                                <div className="flex items-center gap-1.5 mt-0.5">
                                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-950/60 text-blue-300 border border-blue-800/60">
                                    <ShieldCheck className="w-3 h-3 text-blue-400" />
                                    Verified
                                  </span>
                                  <span className="text-[10px] text-zinc-400 font-mono tabular-nums">
                                    {worker.workerId}
                                  </span>
                                </div>
                              </div>
                            </div>

                            {/* Availability Tag */}
                            <span
                              className={`px-2 py-0.5 text-[10px] font-bold rounded-full border shrink-0 ${
                                isAvailable
                                  ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60'
                                  : 'bg-amber-950/60 text-amber-300 border-amber-700/60'
                              }`}
                            >
                              {worker.availability}
                            </span>
                          </div>

                          {/* Headline & Experience */}
                          <div>
                            <p className="text-xs font-semibold text-zinc-100">
                              {worker.headline || worker.skillCategory}
                            </p>
                            <p className="text-[11px] text-zinc-400 mt-0.5 line-clamp-2">
                              {worker.bio || `Specialist with ${worker.experienceYears || 3}+ years of railway coach experience.`}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] text-zinc-400 pt-1.5">
                              <span className="font-bold text-zinc-200 bg-[#111114] border border-zinc-700 px-1.5 py-0.5 rounded">
                                📍 {worker.stationName || worker.stationCode}
                              </span>
                              <span className="font-medium text-zinc-300 bg-[#111114] border border-zinc-800 px-1.5 py-0.5 rounded">
                                {worker.skillCategory}
                              </span>
                            </div>
                          </div>

                          {/* Skills Badges */}
                          <div className="flex flex-wrap gap-1.5 pt-1">
                            {(worker.skills || [worker.skillCategory]).slice(0, 3).map((sk, idx) => (
                              <span
                                key={idx}
                                className="px-2 py-0.5 text-[10px] font-medium rounded-md bg-[#111114] border border-zinc-800 text-zinc-300 truncate max-w-[200px]"
                              >
                                {sk}
                              </span>
                            ))}
                          </div>
                        </div>

                        {/* Card Footer: View Profile & Book Buttons */}
                        <div className="mt-4 pt-3 border-t border-zinc-800 flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setInspectedWorker(worker);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-bold text-zinc-300 hover:text-white px-2.5 py-1.5 rounded-lg hover:bg-zinc-800 transition cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-blue-400" />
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
                            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-sm ${
                              isSelected
                                ? 'bg-blue-600 text-white font-black border border-blue-600'
                                : 'bg-[#111114] hover:bg-zinc-800 hover:border-blue-500/60 text-zinc-200 border border-zinc-700'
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
            <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5 border-b border-zinc-800 pb-2">
              <FileText className="w-4 h-4 text-blue-400" />
              <span>Step 4: Problem Description &amp; Instructions</span>
            </h3>

            <div>
              <label htmlFor="book-description" className="block text-xs font-bold text-zinc-200 mb-1">
                Describe Problem &amp; Exact Seat Location <span className="text-red-500">*</span>
              </label>
              <textarea
                id="book-description"
                required
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="e.g. Charging point socket not supplying current and AC cooling vent dripping water near seat 42 in coach B3. Please inspect upon train halt at the platform."
                className="w-full px-3.5 py-2.5 rounded-xl border border-zinc-700 bg-[#18181D] text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:ring-2 focus:ring-red-600"
              />
            </div>
          </div>

          {/* STEP 5: Review Booking Details & Confirm */}
          <div className="bg-[#18181D] p-5 rounded-2xl border border-zinc-800 space-y-3">
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Step 5: Review Booking Summary
            </h3>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-[#111114] rounded-xl border border-zinc-800">
                <span className="text-[10px] text-zinc-400 font-bold block uppercase">Assigned Specialist</span>
                <span className="font-extrabold text-white text-xs truncate block mt-0.5">
                  {selectedWorker ? selectedWorker.fullName : 'Station Queue Broadcast'}
                </span>
              </div>
              <div className="p-3 bg-[#111114] rounded-xl border border-zinc-800">
                <span className="text-[10px] text-zinc-400 font-bold block uppercase">Service Station</span>
                <span className="font-extrabold text-white text-xs truncate block mt-0.5">
                  {selectedStation.name} ({selectedStation.code})
                </span>
              </div>
              <div className="p-3 bg-[#111114] rounded-xl border border-zinc-800">
                <span className="text-[10px] text-zinc-400 font-bold block uppercase">Train &amp; Coach</span>
                <span className="font-extrabold text-white text-xs truncate block mt-0.5 tabular-nums">
                  {trainNumber || 'N/A'} {coachNumber ? `· ${coachNumber}` : ''}
                </span>
              </div>
              <div className="p-3 bg-[#111114] rounded-xl border border-zinc-800">
                <span className="text-[10px] text-zinc-400 font-bold block uppercase">Service Category</span>
                <span className="font-extrabold text-white text-xs truncate block mt-0.5">
                  {serviceCategory}
                </span>
              </div>
            </div>
          </div>

          {/* Explicit Confirmation Button */}
          <button
            type="submit"
            disabled={submitting}
            className={`w-full py-4 px-6 bg-gradient-to-r from-red-600 to-blue-600 hover:from-red-700 hover:to-blue-700 text-white font-black text-sm rounded-2xl shadow-sm transition-all flex items-center justify-center gap-2 cursor-pointer ${
              submitting ? 'opacity-70 cursor-not-allowed' : ''
            }`}
          >
            <Sparkles className="w-4 h-4 text-white" />
            <span>
              {submitting
                ? 'Securing Booking & Assigning Specialist...'
                : selectedWorker
                ? `Confirm Booking with ${selectedWorker.fullName}`
                : 'Confirm & Dispatch Booking to Station Queue'}
            </span>
          </button>
        </form>

      </div>

      {/* Worker Profile Inspection Modal */}
      {inspectedWorker && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#111114] rounded-3xl max-w-lg w-full border border-zinc-800 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="bg-[#18181D] text-white p-6 relative border-b border-zinc-800">
              <button
                onClick={() => setInspectedWorker(null)}
                className="absolute top-5 right-5 text-zinc-400 hover:text-white p-1.5 rounded-lg hover:bg-zinc-800 transition cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-600 text-white font-black flex items-center justify-center text-lg shadow-sm">
                  {inspectedWorker.fullName.charAt(0)}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white flex items-center gap-2">
                    {inspectedWorker.fullName}
                  </h3>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-400">
                      <ShieldCheck className="w-3.5 h-3.5 text-blue-400" />
                      Verified Railway Specialist
                    </span>
                    <span className="text-[10px] text-zinc-400 font-mono tabular-nums">
                      ID: {inspectedWorker.workerId}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs max-h-[70vh] overflow-y-auto">
              <div>
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                  Professional Headline
                </span>
                <p className="font-bold text-sm text-white mt-0.5">
                  {inspectedWorker.headline || inspectedWorker.skillCategory}
                </p>
              </div>

              <div>
                <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-wider block">
                  Background &amp; Biography
                </span>
                <p className="text-zinc-300 leading-relaxed mt-1">
                  {inspectedWorker.bio || 'Verified Indian Railways technician registered under the central gig workforce roster.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-zinc-800">
                <div>
                  <span className="text-[10px] font-bold text-zinc-400 uppercase block">
                    Experience
                  </span>
                  <p className="font-extrabold text-white tabular-nums">
                    {inspectedWorker.experienceYears || 3}+ Years on Coach Services
                  </p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-zinc-400 uppercase block">
                    Jobs Completed
                  </span>
                  <p className="font-extrabold text-white tabular-nums">
                    {inspectedWorker.totalJobsCompleted || 0} Grievance Calls
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-800">
                <span className="text-[10px] font-bold text-zinc-400 uppercase block mb-1.5">
                  Registered Stations Served
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(inspectedWorker.stationCodes || [inspectedWorker.stationCode]).map((sc) => (
                    <span
                      key={sc}
                      className="px-2 py-0.5 rounded text-[11px] font-bold bg-blue-950/60 text-blue-300 border border-blue-800/60"
                    >
                      {sc}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-800">
                <span className="text-[10px] font-bold text-zinc-400 uppercase block mb-1.5">
                  Verified Skills
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(inspectedWorker.skills || [inspectedWorker.skillCategory]).map((sk, idx) => (
                    <span
                      key={idx}
                      className="px-2 py-0.5 rounded text-[11px] font-medium bg-[#18181D] text-zinc-200 border border-zinc-700"
                    >
                      {sk}
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-2 border-t border-zinc-800">
                <span className="text-[10px] font-bold text-zinc-400 uppercase block">
                  Qualifications &amp; Verification
                </span>
                <p className="text-[11px] text-zinc-300 font-medium mt-0.5">
                  {inspectedWorker.qualifications || 'Certified Technical Qualifications Verified by Divisional HQ'}
                </p>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 bg-[#18181D] border-t border-zinc-800 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setInspectedWorker(null)}
                className="px-4 py-2 text-xs font-semibold text-zinc-400 hover:text-white cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  setSelectedWorkerId(inspectedWorker.id);
                  setInspectedWorker(null);
                }}
                className="px-5 py-2 rounded-xl text-xs font-black bg-blue-600 hover:bg-blue-700 text-white shadow-sm transition cursor-pointer"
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
