import React, { useState, useMemo } from 'react';
import { Worker, WorkerSkillCategory, ViewMode } from '../types';
import { WORKER_SKILL_CATEGORIES, RAILWAY_STATIONS } from '../data/mockData';
import { SERVICE_VISUALS, getWorkerSkillImage } from '../data/serviceVisuals';
import {
  Search,
  MapPin,
  Briefcase,
  Star,
  ShieldCheck,
  Eye,
  ArrowRight,
  X,
  Check,
} from 'lucide-react';

interface ServiceDiscoveryMarketplaceProps {
  workers: Worker[];
  onSelectWorkerForBooking: (worker: Worker, category?: WorkerSkillCategory) => void;
  onNavigate?: (view: ViewMode) => void;
  currentUser?: any;
}

export const ServiceDiscoveryMarketplace: React.FC<ServiceDiscoveryMarketplaceProps> = ({
  workers,
  onSelectWorkerForBooking,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStation, setSelectedStation] = useState<string>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(false);
  const [inspectedWorker, setInspectedWorker] = useState<Worker | null>(null);
  const [failedImages, setFailedImages] = useState<Record<number, boolean>>({});

  const filteredWorkers = useMemo(() => {
    return (workers || []).filter((w) => {
      if (w.verificationStatus === 'Rejected' || w.verificationStatus === 'Suspended') return false;
      if (onlyAvailable && w.availability !== 'Available') return false;

      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase().trim();
        const qDigits = q.replace(/\D/g, '');
        const inName = (w.fullName || '').toLowerCase().includes(q);
        const inId = (w.workerId || '').toLowerCase().includes(q);
        const inMobile = qDigits.length >= 3 && (w.mobile || '').replace(/\D/g, '').includes(qDigits);
        const inCategory = (w.skillCategory || '').toLowerCase().includes(q);
        const inCity = (w.city || '').toLowerCase().includes(q);
        const inStation = (w.stationName || '').toLowerCase().includes(q) || (w.stationCode || '').toLowerCase().includes(q);
        const inSkills = Array.isArray(w.skills) && w.skills.some((sk) => sk.toLowerCase().includes(q));
        return inName || inId || inMobile || inCategory || inCity || inStation || inSkills;
      }

      if (selectedStation !== 'ALL') {
        const matchesStation =
          w.stationCode === selectedStation ||
          (Array.isArray(w.stationCodes) && w.stationCodes.includes(selectedStation));
        if (!matchesStation) return false;
      }

      if (selectedCategory !== 'ALL') {
        const cat = selectedCategory.toLowerCase();
        const matchesCat = w.skillCategory.toLowerCase() === cat || w.skillCategory.toLowerCase().includes(cat);
        if (!matchesCat) return false;
      }

      return true;
    });
  }, [workers, searchTerm, selectedStation, selectedCategory, onlyAvailable]);

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedStation('ALL');
    setSelectedCategory('ALL');
    setOnlyAvailable(false);
  };

  return (
    <div className="space-y-6">
      {/* Search & Service Plan Visual Strip */}
      <div className="bg-white/95 rounded-3xl border border-slate-200 shadow-xs p-6 space-y-5">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
            Find Assistance Near Your Station
          </h2>
          <p className="text-xs text-slate-600 mt-1">
            Select a problem type or search verified technicians by station.
          </p>
        </div>

        {/* Visual Problem/Service Selector Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {SERVICE_VISUALS.map((item) => {
            const isSelected = selectedCategory === item.workerSkill;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedCategory(isSelected ? 'ALL' : item.workerSkill)}
                className={`group text-left rounded-2xl border overflow-hidden transition cursor-pointer ${
                  isSelected
                    ? 'border-blue-600 ring-2 ring-blue-200 bg-blue-50'
                    : 'border-slate-200 bg-slate-50 hover:border-blue-400 hover:bg-white'
                }`}
              >
                <div className="h-20 overflow-hidden bg-slate-200">
                  <img
                    src={item.image}
                    alt={item.title}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                  />
                </div>
                <div className="p-2">
                  <span className="text-[11px] font-black text-slate-900 block truncate">
                    {item.title}
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Filter Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 pt-1">
          <div className="md:col-span-5 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search problem or skill..."
              className="w-full pl-9 pr-8 py-2.5 text-xs bg-white border border-slate-300 rounded-xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 font-medium"
            />
            {searchTerm && (
              <button onClick={() => setSearchTerm('')} className="absolute right-3 top-3 text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="md:col-span-4 relative">
            <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
            <select
              value={selectedStation}
              onChange={(e) => setSelectedStation(e.target.value)}
              className="w-full pl-9 pr-3.5 py-2.5 text-xs bg-white border border-slate-300 rounded-xl text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
            >
              <option value="ALL">All Railway Stations</option>
              {RAILWAY_STATIONS.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.name} ({st.code})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3.5 py-2.5 text-xs bg-white border border-slate-300 rounded-xl text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-blue-600 cursor-pointer"
            >
              <option value="ALL">All Categories</option>
              {WORKER_SKILL_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-3">
            <label className="flex items-center gap-2 cursor-pointer font-bold text-slate-700">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(e) => setOnlyAvailable(e.target.checked)}
                className="rounded border-slate-300 text-blue-600 accent-blue-600"
              />
              <span>Available Now</span>
            </label>

            {(searchTerm || selectedStation !== 'ALL' || selectedCategory !== 'ALL' || onlyAvailable) && (
              <button onClick={handleClearFilters} className="text-xs font-bold text-blue-700 hover:underline cursor-pointer">
                Clear Filters
              </button>
            )}
          </div>

          <div className="text-xs text-slate-600 font-semibold tabular-nums">
            <strong className="text-slate-900">{filteredWorkers.length}</strong> specialist(s)
          </div>
        </div>
      </div>

      {/* Worker Cards */}
      {filteredWorkers.length === 0 ? (
        <div className="bg-white/95 rounded-3xl border border-slate-200 p-10 text-center space-y-3">
          <Briefcase className="w-10 h-10 text-slate-400 mx-auto" />
          <h4 className="text-base font-bold text-slate-900">No Matching Workers</h4>
          <button
            onClick={handleClearFilters}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredWorkers.map((worker) => {
            const avatarSrc = worker.profileImage || worker.verificationPhoto || getWorkerSkillImage(worker.skillCategory);
            const showInitialsFallback = failedImages[worker.id];

            return (
              <div
                key={worker.id}
                className="bg-white/95 rounded-2xl border border-slate-200 p-5 shadow-xs hover:border-blue-400 transition-all flex flex-col justify-between group"
              >
                <div className="space-y-3.5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {showInitialsFallback ? (
                        <div className="w-12 h-12 rounded-xl bg-blue-600 text-white font-black flex items-center justify-center text-base shrink-0">
                          {worker.fullName.charAt(0)}
                        </div>
                      ) : (
                        <img
                          src={avatarSrc}
                          alt={worker.fullName}
                          onError={() => setFailedImages((prev) => ({ ...prev, [worker.id]: true }))}
                          className="w-12 h-12 rounded-xl object-cover border border-slate-200 shrink-0"
                        />
                      )}
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="text-sm font-black text-slate-900 truncate max-w-[140px]">
                            {worker.fullName}
                          </h4>
                          <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                        </div>
                        <span className="text-[10px] font-mono tabular-nums font-bold text-blue-700 bg-blue-50 border border-blue-200 px-1.5 py-0.5 rounded inline-block mt-0.5">
                          {worker.workerId}
                        </span>
                      </div>
                    </div>

                    <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold shrink-0 ${
                      worker.availability === 'Available'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    }`}>
                      {worker.availability}
                    </span>
                  </div>

                  <div>
                    <span className="text-xs font-black text-slate-900 block">
                      {worker.skillCategory}
                    </span>
                    <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">
                      {worker.bio || worker.headline || 'Verified railway specialist stationed for coach assistance.'}
                    </p>
                  </div>

                  <div className="space-y-1 text-xs text-slate-600 pt-2.5 border-t border-slate-100">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px]">Station:</span>
                      <strong className="text-slate-900 font-bold text-[11px]">
                        {worker.stationName} ({worker.stationCode})
                      </strong>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[11px]">Rating:</span>
                      <div className="flex items-center gap-1">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-current" />
                        <strong className="text-slate-900 text-xs font-bold tabular-nums">
                          {worker.rating ? worker.rating.toFixed(1) : '5.0'}
                        </strong>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setInspectedWorker(worker)}
                    className="py-2 px-3 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5 text-blue-600" />
                    <span>Profile</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelectWorkerForBooking(worker, worker.skillCategory as WorkerSkillCategory)}
                    className="py-2 px-3 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <span>Book</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Profile Modal */}
      {inspectedWorker && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4">
          <div className="bg-white rounded-3xl border border-slate-200 max-w-lg w-full p-6 sm:p-8 shadow-xl relative space-y-5 max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setInspectedWorker(null)}
              className="absolute right-5 top-5 p-2 rounded-full hover:bg-slate-100 text-slate-500 hover:text-slate-900 transition cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-4">
              <img
                src={inspectedWorker.profileImage || inspectedWorker.verificationPhoto || getWorkerSkillImage(inspectedWorker.skillCategory)}
                alt={inspectedWorker.fullName}
                className="w-16 h-16 rounded-2xl object-cover border border-slate-200"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-xl font-black text-slate-900">{inspectedWorker.fullName}</h3>
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                </div>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-mono font-bold bg-blue-50 text-blue-700 border border-blue-200 px-2 py-0.5 rounded">
                    {inspectedWorker.workerId}
                  </span>
                  <span className="text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded">
                    {inspectedWorker.verificationStatus}
                  </span>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Station:</span>
                <strong className="text-slate-900">{inspectedWorker.stationName} ({inspectedWorker.stationCode})</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Experience:</span>
                <strong className="text-slate-900 tabular-nums">{inspectedWorker.experienceYears} Years</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Completed Tasks:</span>
                <strong className="text-emerald-700 tabular-nums">{inspectedWorker.totalJobsCompleted || 14}</strong>
              </div>
            </div>

            {Array.isArray(inspectedWorker.skills) && (
              <div className="flex flex-wrap gap-1.5">
                {inspectedWorker.skills.map((sk) => (
                  <span key={sk} className="text-xs font-semibold bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg border border-emerald-200 flex items-center gap-1">
                    <Check className="w-3 h-3 text-emerald-600" />
                    <span>{sk}</span>
                  </span>
                ))}
              </div>
            )}

            <div className="pt-3 border-t border-slate-200 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setInspectedWorker(null)}
                className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold rounded-xl cursor-pointer"
              >
                Close
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = inspectedWorker;
                  setInspectedWorker(null);
                  onSelectWorkerForBooking(target, target.skillCategory as WorkerSkillCategory);
                }}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-xl flex items-center gap-2 cursor-pointer"
              >
                <span>Book Specialist</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
