import React, { useState } from 'react';
import { Complaint, ViewMode } from '../types';
import { Search, X, AlertCircle, ArrowRight } from 'lucide-react';

interface QuickTrackModalProps {
  complaints: Complaint[];
  isOpen: boolean;
  onClose: () => void;
  onSelectComplaint: (complaint: Complaint) => void;
  onNavigate: (view: ViewMode) => void;
}

export const QuickTrackModal: React.FC<QuickTrackModalProps> = ({
  complaints,
  isOpen,
  onClose,
  onSelectComplaint,
  onNavigate,
}) => {
  const [query, setQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);

  if (!isOpen) return null;

  const cleanQuery = query.trim().toLowerCase();
  const matchedComplaint = complaints.find((c) => {
    if (!cleanQuery) return false;
    const cid = (c.complaintId || '').toLowerCase();
    const pnr = (c.pnrNumber || '').toLowerCase();
    const train = (c.trainNumber || '').toLowerCase();
    const mobile = (c.passengerMobile || '').toLowerCase();
    return cid === cleanQuery || pnr === cleanQuery || cid.includes(cleanQuery) || pnr.includes(cleanQuery) || mobile === cleanQuery || train.includes(cleanQuery);
  });

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setHasSearched(true);
  };

  const handleViewDetails = (c: Complaint) => {
    onSelectComplaint(c);
    onClose();
    onNavigate('complaint-details');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-[#111114] rounded-3xl border border-zinc-800 shadow-2xl max-w-xl w-full p-6 sm:p-8 space-y-6 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-zinc-800">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-950/60 text-blue-300 text-[10px] font-extrabold uppercase tracking-wider mb-1 border border-blue-800/60">
              REAL-TIME GRIEVANCE TRACKER
            </div>
            <h3 className="text-xl font-extrabold text-white">
              Track Grievance / PNR Status
            </h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Enter your Reference ID (e.g., <button type="button" onClick={() => { setQuery('RC1002'); setHasSearched(true); }} className="font-mono font-bold text-blue-400 hover:text-blue-300 underline cursor-pointer">RC1002</button> or <button type="button" onClick={() => { setQuery('RC1001'); setHasSearched(true); }} className="font-mono font-bold text-blue-400 hover:text-blue-300 underline cursor-pointer">RC1001</button>) or 10-digit PNR.
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close tracker modal"
            className="p-1.5 text-zinc-400 hover:text-white rounded-lg hover:bg-zinc-800 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Input Form */}
        <form onSubmit={handleSearch} className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHasSearched(false);
              }}
              aria-label="Reference ID or 10-digit PNR"
              placeholder="Enter Reference ID (RC1001) or 10-digit PNR..."
              className="w-full pl-10 pr-24 py-3 text-xs sm:text-sm bg-[#18181D] border border-zinc-700 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-600 text-zinc-100 placeholder:text-zinc-500 font-medium shadow-2xs"
              autoFocus
            />
            <button
              type="submit"
              className="absolute right-2 top-2 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold rounded-xl transition cursor-pointer shadow-xs"
            >
              Search
            </button>
          </div>

          {/* Quick Inquiry Shortcuts */}
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
            <span>Recent Inquiries:</span>
            {complaints.slice(0, 3).map((c) => (
              <button
                key={c.complaintId}
                type="button"
                onClick={() => {
                  setQuery(c.complaintId);
                  setHasSearched(true);
                }}
                className="font-mono tabular-nums font-bold text-blue-300 bg-blue-950/50 hover:bg-blue-900/60 px-2 py-0.5 rounded-md border border-blue-800/50 transition cursor-pointer"
              >
                #{c.complaintId}
              </button>
            ))}
          </div>
        </form>

        {/* Search Result Display */}
        {hasSearched && (
          <div className="space-y-3">
            {matchedComplaint ? (
              <div className="p-4 rounded-2xl border border-blue-700/50 bg-[#18181D] space-y-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums font-extrabold text-sm text-white">
                      #{matchedComplaint.complaintId}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                        matchedComplaint.status === 'Resolved'
                          ? 'bg-emerald-950/60 text-emerald-300 border-emerald-800/60'
                          : matchedComplaint.status === 'In Progress'
                          ? 'bg-blue-950/60 text-blue-300 border-blue-700/60'
                          : 'bg-red-950/60 text-red-300 border-red-700/60'
                      }`}
                    >
                      {matchedComplaint.status}
                    </span>
                  </div>
                  <span className="text-[11px] text-zinc-400 font-mono tabular-nums">
                    {matchedComplaint.createdAt.slice(0, 10)}
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-white">{matchedComplaint.subject}</h4>
                  <p className="text-[11px] text-zinc-400 line-clamp-2 mt-0.5">{matchedComplaint.description}</p>
                </div>

                <div className="pt-2 border-t border-zinc-800 flex items-center justify-between">
                  <span className="text-[11px] text-zinc-400 font-medium">
                    Train: <strong className="text-zinc-100">{matchedComplaint.trainNumber}</strong> · Coach {matchedComplaint.location || 'N/A'}
                  </span>
                  <button
                    onClick={() => handleViewDetails(matchedComplaint)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-blue-400 hover:text-blue-300 cursor-pointer"
                  >
                    <span>View Case File</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-[#18181D] border border-zinc-800 text-center space-y-1.5">
                <AlertCircle className="w-6 h-6 text-red-500 mx-auto" />
                <h4 className="text-xs font-bold text-white">No matching grievance record found</h4>
                <p className="text-[11px] text-zinc-400">
                  Please check the reference number or PNR. Alternatively, sign in to view your complete case history.
                </p>
              </div>
            )}
          </div>
        )}

        <div className="text-center pt-2">
          <button
            onClick={() => {
              onClose();
              onNavigate('register-complaint');
            }}
            className="text-xs font-bold text-blue-400 hover:text-blue-300 underline cursor-pointer"
          >
            File a New Grievance Complaint &rarr;
          </button>
        </div>

      </div>
    </div>
  );
};
