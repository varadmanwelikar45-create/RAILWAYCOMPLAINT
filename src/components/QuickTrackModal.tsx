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
    <div className="fixed inset-0 z-50 bg-slate-900/55 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-xl w-full p-6 sm:p-8 space-y-6">
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-slate-200">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-extrabold uppercase tracking-wider mb-1 border border-blue-200">
              REAL-TIME TRACKER
            </div>
            <h3 className="text-xl font-extrabold text-slate-900">
              Track Grievance / PNR
            </h3>
            <p className="text-xs text-slate-600 mt-0.5">
              Try <button type="button" onClick={() => { setQuery('RC1002'); setHasSearched(true); }} className="font-mono font-bold text-blue-600 hover:text-blue-800 underline cursor-pointer">RC1002</button> or <button type="button" onClick={() => { setQuery('RC1001'); setHasSearched(true); }} className="font-mono font-bold text-blue-600 hover:text-blue-800 underline cursor-pointer">RC1001</button> or 10-digit PNR.
            </p>
          </div>

          <button
            onClick={onClose}
            aria-label="Close tracker modal"
            className="p-1.5 text-slate-400 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSearch} className="space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setHasSearched(false);
              }}
              aria-label="Reference ID or 10-digit PNR"
              placeholder="Enter Reference ID (RC1001) or PNR..."
              className="w-full pl-10 pr-24 py-3 text-xs sm:text-sm bg-white border border-slate-300 rounded-2xl focus:outline-none focus:ring-2 focus:ring-blue-600 text-slate-900 placeholder:text-slate-400 font-medium shadow-xs"
              autoFocus
            />
            <button
              type="submit"
              className="absolute right-2 top-2 px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold rounded-xl transition cursor-pointer shadow-xs"
            >
              Search
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
            <span>Recent:</span>
            {complaints.slice(0, 3).map((c) => (
              <button
                key={c.complaintId}
                type="button"
                onClick={() => {
                  setQuery(c.complaintId);
                  setHasSearched(true);
                }}
                className="font-mono tabular-nums font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-2 py-0.5 rounded-md border border-blue-200 transition cursor-pointer"
              >
                #{c.complaintId}
              </button>
            ))}
          </div>
        </form>

        {hasSearched && (
          <div className="space-y-3">
            {matchedComplaint ? (
              <div className="p-4 rounded-2xl border border-blue-200 bg-sky-50/70 space-y-3 shadow-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="font-mono tabular-nums font-extrabold text-sm text-slate-900">
                      #{matchedComplaint.complaintId}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold rounded-full border ${
                        matchedComplaint.status === 'Resolved'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : matchedComplaint.status === 'In Progress'
                          ? 'bg-blue-50 text-blue-700 border-blue-200'
                          : 'bg-orange-50 text-orange-700 border-orange-200'
                      }`}
                    >
                      {matchedComplaint.status}
                    </span>
                  </div>
                  <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                    {matchedComplaint.createdAt.slice(0, 10)}
                  </span>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-slate-900">{matchedComplaint.subject}</h4>
                  <p className="text-[11px] text-slate-600 line-clamp-2 mt-0.5">{matchedComplaint.description}</p>
                </div>

                <div className="pt-2 border-t border-blue-200 flex items-center justify-between">
                  <span className="text-[11px] text-slate-600 font-medium">
                    Train: <strong className="text-slate-900">{matchedComplaint.trainNumber}</strong> · {matchedComplaint.location || 'N/A'}
                  </span>
                  <button
                    onClick={() => handleViewDetails(matchedComplaint)}
                    className="inline-flex items-center gap-1 text-xs font-bold text-blue-700 hover:text-blue-900 cursor-pointer"
                  >
                    <span>View Details</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-1.5">
                <AlertCircle className="w-6 h-6 text-orange-600 mx-auto" />
                <h4 className="text-xs font-bold text-slate-900">No matching grievance found</h4>
                <p className="text-[11px] text-slate-600">Check your Reference ID or PNR number.</p>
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
            className="text-xs font-bold text-blue-600 hover:text-blue-800 underline cursor-pointer"
          >
            File a New Complaint &rarr;
          </button>
        </div>
      </div>
    </div>
  );
};
