import React, { useState, useRef, useEffect } from 'react';
import { Complaint, ComplaintCategory, User, ViewMode, AIComplaintAnalysis } from '../types';
import { ALLOWED_CATEGORIES } from '../data/mockData';
import { SERVICE_VISUALS, getComplaintCategoryImage } from '../data/serviceVisuals';
import { AIVoiceAssistantModal } from './AIVoiceAssistantModal';
import {
  ArrowLeft,
  Send,
  AlertCircle,
  Sparkles,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  RefreshCw,
  Train,
  Calendar,
  Tag,
  MapPin,
  Hash,
  Mic,
  MicOff,
  Image as ImageIcon,
  UploadCloud,
  Volume2,
  Bot,
  Wand2,
  Trash2,
} from 'lucide-react';

interface RegisterComplaintProps {
  currentUser: User;
  onSubmitComplaint: (
    newComplaint: Omit<Complaint, 'id' | 'complaintId' | 'createdAt' | 'updatedAt'>
  ) => Promise<Complaint> | Complaint;
  onNavigate: (view: ViewMode) => void;
  onSelectComplaint: (complaint: Complaint) => void;
  onBack?: () => void;
}

const PRESET_TEMPLATES = [
  {
    label: '✨ Washroom Cleaning',
    category: 'Cleanliness' as ComplaintCategory,
    train: '12951 / Mumbai Rajdhani Express',
    pnr: '2458901234',
    location: 'Coach B3, Berth 24',
    subject: 'Waterlogged washroom and no liquid soap in coach B3',
    description: 'The toilet in Coach B3 was uncleaned, waterlogged, and lacked soap between Surat and Kota.',
  },
  {
    label: '🍱 Catering Quality',
    category: 'Catering and Food Quality' as ComplaintCategory,
    train: '22436 / Vande Bharat Express',
    pnr: '8765432190',
    location: 'Executive Chair Car C1, Seat 14',
    subject: 'Stale and cold dinner meal served after Kanpur',
    description: 'Dinner meal served in executive car C1 was cold and stale.',
  },
  {
    label: '⚡ AC & Electrical',
    category: 'Electrical Issues' as ComplaintCategory,
    train: '12002 / Bhopal Shatabdi',
    pnr: '4521098734',
    location: 'Coach C4, Seat 42',
    subject: 'AC cooling unit stopped working for over 2 hours',
    description: 'Air conditioning stopped functioning after Mathura. Charging socket is also not working.',
  },
  {
    label: '💧 Water Availability',
    category: 'Water Availability' as ComplaintCategory,
    train: '12259 / Sealdah Bikaner Duronto',
    pnr: '9812345678',
    location: 'Coach A2, Berth 12',
    subject: 'Overhead water tank empty since early morning',
    description: 'Washrooms in coach A2 ran out of water after Mughalsarai junction.',
  },
];

export const RegisterComplaint: React.FC<RegisterComplaintProps> = ({
  currentUser,
  onSubmitComplaint,
  onNavigate,
  onSelectComplaint,
  onBack,
}) => {
  const [trainNumber, setTrainNumber] = useState('');
  const [pnrNumber, setPnrNumber] = useState('');
  const [journeyDate, setJourneyDate] = useState(new Date().toISOString().slice(0, 10));
  const [category, setCategory] = useState<ComplaintCategory>('Cleanliness');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState('');
  const [severity, setSeverity] = useState<'Urgent' | 'High' | 'Medium' | 'Low'>('Medium');
  const [error, setError] = useState<string | null>(null);
  const [presetNotice, setPresetNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [submittedComplaint, setSubmittedComplaint] = useState<Complaint | null>(null);
  const [pendingVoiceComplaint, setPendingVoiceComplaint] = useState<Complaint | null>(null);
  const [copiedId, setCopiedId] = useState(false);
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState(false);

  const [uploadedImageBase64, setUploadedImageBase64] = useState<string | null>(null);
  const [imageMimeType, setImageMimeType] = useState<string>('image/jpeg');
  const [imageFileName, setImageFileName] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [voiceAudioBase64, setVoiceAudioBase64] = useState<string | null>(null);
  const [voiceMimeType, setVoiceMimeType] = useState<string>('audio/webm');
  const [voiceAudioUrl, setVoiceAudioUrl] = useState<string | null>(null);
  const [liveTranscript, setLiveTranscript] = useState<string>('');

  const [isAnalyzingAI, setIsAnalyzingAI] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<AIComplaintAnalysis | null>(null);
  const [aiSuccessBadge, setAiSuccessBadge] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<any>(null);
  const speechRecognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) clearInterval(timerIntervalRef.current);
      if (speechRecognitionRef.current) {
        try { speechRecognitionRef.current.stop(); } catch (e) {}
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        try { mediaRecorderRef.current.stop(); } catch (e) {}
      }
    };
  }, []);

  const handleImageFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file (JPEG, PNG, WEBP).');
      return;
    }

    setImageFileName(file.name);
    setImageMimeType(file.type || 'image/jpeg');

    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      setUploadedImageBase64(result);
      setError(null);
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    setUploadedImageBase64(null);
    setImageFileName(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const startVoiceRecording = async () => {
    setError(null);
    audioChunksRef.current = [];
    setRecordingSeconds(0);
    setLiveTranscript('');

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError('Voice microphone access is not supported by your browser.');
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mime = MediaRecorder.isTypeSupported('audio/webm')
        ? 'audio/webm'
        : MediaRecorder.isTypeSupported('audio/mp4')
        ? 'audio/mp4'
        : 'audio/ogg';
      setVoiceMimeType(mime);

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mime });
        const audioUrl = URL.createObjectURL(audioBlob);
        setVoiceAudioUrl(audioUrl);

        const reader = new FileReader();
        reader.onloadend = () => {
          setVoiceAudioBase64(reader.result as string);
        };
        reader.readAsDataURL(audioBlob);

        stream.getTracks().forEach((track) => track.stop());
      };

      recorder.start();
      setIsRecording(true);

      timerIntervalRef.current = setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);

      const SpeechRecognition =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      if (SpeechRecognition) {
        try {
          const recognition = new SpeechRecognition();
          recognition.continuous = true;
          recognition.interimResults = true;
          recognition.lang = 'en-IN';

          recognition.onresult = (event: any) => {
            let current = '';
            for (let i = 0; i < event.results.length; i++) {
              current += event.results[i][0].transcript;
            }
            setLiveTranscript(current);
          };

          recognition.start();
          speechRecognitionRef.current = recognition;
        } catch (e) {}
      }
    } catch (err: any) {
      console.error('Microphone error:', err);
      setError('Could not access microphone. Please grant permission or type your grievance.');
      setIsRecording(false);
    }
  };

  const stopVoiceRecording = () => {
    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (speechRecognitionRef.current) {
      try { speechRecognitionRef.current.stop(); } catch (e) {}
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const handleRemoveVoice = () => {
    setVoiceAudioBase64(null);
    setVoiceAudioUrl(null);
    setLiveTranscript('');
    setRecordingSeconds(0);
  };

  const handleAnalyzeWithAI = async () => {
    if (!uploadedImageBase64 && !voiceAudioBase64 && !liveTranscript && !description) {
      setError('Please upload a photo, record a voice note, or add brief details for AI analysis.');
      return;
    }

    setError(null);
    setIsAnalyzingAI(true);
    setAiSuccessBadge(null);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 20000);

    try {
      const res = await fetch('/api/analyze-complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          imageBase64: uploadedImageBase64,
          mimeType: imageMimeType,
          voiceBase64: voiceAudioBase64,
          voiceMimeType: voiceMimeType,
          voiceText: liveTranscript,
          notes: description || subject,
        }),
      });

      const rawText = await res.text();
      let data: any = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        data = null;
      }

      if (res.ok && data?.success && data?.analysis) {
        const result: AIComplaintAnalysis = data.analysis;
        setAiAnalysis(result);

        if (result.category && ALLOWED_CATEGORIES.includes(result.category)) {
          setCategory(result.category);
        }
        if (result.subject) {
          setSubject(result.subject);
        }
        if (result.description) {
          setDescription(result.description);
        }
        if (result.severity) {
          setSeverity(result.severity);
        }
        if (result.locationHint && !location) {
          setLocation(result.locationHint);
        }
        if (result.transcribedText && !liveTranscript) {
          setLiveTranscript(result.transcribedText);
        }

        setAiSuccessBadge(
          `AI Classified: "${result.category}" · Specialist: ${result.recommendedRole}`
        );
      } else {
        setError(data?.message || 'AI analysis could not complete. Please fill details manually.');
      }
    } catch (err: any) {
      console.error('AI analysis error:', err);
      setError(
        err?.name === 'AbortError'
          ? 'AI analysis timed out. Please try again or fill manually.'
          : 'AI service unreachable. You can fill details manually.'
      );
    } finally {
      clearTimeout(timeoutId);
      setIsAnalyzingAI(false);
    }
  };

  const applyPreset = (template: typeof PRESET_TEMPLATES[0]) => {
    setTrainNumber(template.train);
    setPnrNumber(template.pnr);
    setCategory(template.category);
    setLocation(template.location);
    setSubject(template.subject);
    setDescription(template.description);
    setPresetNotice(`Loaded "${template.label}" template`);
    setTimeout(() => setPresetNotice(null), 3000);
  };

  const handleCopyId = (id: string) => {
    navigator.clipboard?.writeText?.(id);
    setCopiedId(true);
    setTimeout(() => setCopiedId(false), 2500);
  };

  const handleResetForm = () => {
    setSubmittedComplaint(null);
    setTrainNumber('');
    setPnrNumber('');
    setCategory('Cleanliness');
    setSubject('');
    setDescription('');
    setLocation('');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!trainNumber.trim()) {
      setError('Train Number or Train Name is required.');
      return;
    }
    if (!journeyDate) {
      setError('Journey Date is required.');
      return;
    }
    if (!category) {
      setError('Please select a complaint category.');
      return;
    }
    if (!subject.trim()) {
      setError('Complaint Subject is required.');
      return;
    }
    if (!description.trim()) {
      setError('Complaint Description is required.');
      return;
    }

    if (pnrNumber && !/^\d{10}$/.test(pnrNumber.trim())) {
      setError('PNR Number must be 10 digits if provided.');
      return;
    }

    setSubmitting(true);
    try {
      const generatedRef = `RM-2026-${Math.floor(100000 + Math.random() * 900000)}`;
      const resolvedPriority = severity === 'Urgent' ? 'Emergency' : (severity === 'High' ? 'High' : (severity === 'Low' ? 'Low' : 'Medium'));

      const created = await Promise.resolve(
        onSubmitComplaint({
          userId: currentUser.id,
          passengerName: currentUser.fullName,
          passengerEmail: currentUser.email,
          passengerMobile: currentUser.mobile,
          trainNumber: trainNumber.trim(),
          pnrNumber: pnrNumber.trim() || undefined,
          journeyDate,
          category,
          subject: subject.trim(),
          description: description.trim(),
          location: location.trim() || undefined,
          status: 'Pending',
          imageUrl: uploadedImageBase64 || undefined,
          voiceUrl:
            voiceAudioBase64 && voiceAudioBase64.length < 2_500_000
              ? voiceAudioBase64
              : voiceAudioUrl || undefined,
          severity,
          priority: resolvedPriority,
          railMadadRef: generatedRef,
          slaMinutesRemaining: 120,
          aiAnalysis: aiAnalysis || undefined,
        })
      );

      setSubmittedComplaint(created);
    } catch (err: any) {
      setError(err?.message || 'Failed to submit complaint. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (submittedComplaint) {
    return (
      <div className="max-w-3xl mx-auto py-8 sm:py-12 px-4 sm:px-6">
        <div className="bg-white/95 rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-10 space-y-6">
          <div className="text-center space-y-3 pb-6 border-b border-slate-200">
            <div className="w-16 h-16 mx-auto rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center shadow-xs">
              <CheckCircle2 className="w-9 h-9 text-emerald-600" />
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-black uppercase tracking-wider border border-emerald-200">
              Grievance Registered
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Complaint Sent Live
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 max-w-lg mx-auto">
              Officer Control and Gig Workers on duty have received your complaint across all synced portals.
            </p>
          </div>

          <div className="bg-blue-50/70 p-5 sm:p-6 rounded-2xl border-2 border-dashed border-blue-400 flex flex-col sm:flex-row items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 block mb-1">
                Tracking ID
              </span>
              <div className="flex items-center gap-2">
                <span className="font-mono tabular-nums text-2xl sm:text-3xl font-black text-slate-900 tracking-wider">
                  {submittedComplaint.complaintId}
                </span>
                <span className="px-2 py-0.5 rounded text-[11px] font-black uppercase bg-amber-50 text-amber-700 border border-amber-200">
                  {submittedComplaint.status}
                </span>
              </div>
              {submittedComplaint.railMadadRef && (
                <div className="mt-1.5">
                  <span className="font-mono tabular-nums text-xs font-bold text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200 inline-block">
                    RailMadad Ref: {submittedComplaint.railMadadRef}
                  </span>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => handleCopyId(submittedComplaint.complaintId)}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition flex items-center gap-2 cursor-pointer shadow-xs shrink-0"
            >
              {copiedId ? (
                <>
                  <Check className="w-4 h-4 text-white" />
                  <span>Copied!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-white" />
                  <span>Copy Tracking ID</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-3 pt-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
              <Train className="w-3.5 h-3.5 text-blue-600" />
              <span>Summary</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
              <div className="flex items-start gap-2">
                <Train className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-500 block text-[11px]">Train</span>
                  <strong className="text-slate-900 font-bold">{submittedComplaint.trainNumber}</strong>
                </div>
              </div>

              {submittedComplaint.pnrNumber && (
                <div className="flex items-start gap-2">
                  <Hash className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 block text-[11px]">PNR</span>
                    <strong className="font-mono tabular-nums text-slate-900 font-bold">{submittedComplaint.pnrNumber}</strong>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-2">
                <Tag className="w-4 h-4 text-orange-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-500 block text-[11px]">Category</span>
                  <strong className="text-slate-900 font-bold">{submittedComplaint.category}</strong>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <Calendar className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <div>
                  <span className="text-slate-500 block text-[11px]">Date</span>
                  <strong className="text-slate-900 font-bold tabular-nums">{submittedComplaint.journeyDate}</strong>
                </div>
              </div>

              {submittedComplaint.location && (
                <div className="flex items-start gap-2 sm:col-span-2">
                  <MapPin className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="text-slate-500 block text-[11px]">Coach / Location</span>
                    <strong className="text-slate-900 font-bold">{submittedComplaint.location}</strong>
                  </div>
                </div>
              )}

              <div className="sm:col-span-2 pt-2 border-t border-slate-200">
                <span className="text-slate-500 block text-[11px]">Subject</span>
                <p className="text-slate-900 font-bold mt-0.5">{submittedComplaint.subject}</p>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              onClick={handleResetForm}
              className="w-full sm:w-auto px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-xl transition cursor-pointer"
            >
              File Another Complaint
            </button>

            <div className="flex flex-col sm:flex-row items-center gap-2.5 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => onNavigate('user-dashboard')}
                className="w-full sm:w-auto px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-xl transition cursor-pointer"
              >
                My Dashboard
              </button>

              <button
                type="button"
                onClick={() => {
                  onSelectComplaint(submittedComplaint);
                  onNavigate('complaint-details');
                }}
                className="w-full sm:w-auto px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-black rounded-xl transition flex items-center justify-center gap-1.5 cursor-pointer shadow-xs"
              >
                <span>Track Live</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 sm:px-6">
      <div className="mb-5">
        <button
          onClick={onBack || (() => onNavigate('user-dashboard'))}
          className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-700 bg-white/95 hover:bg-blue-50 hover:text-blue-700 px-3.5 py-2 rounded-xl border border-slate-200 shadow-xs transition cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 text-blue-600" />
          <span>Back</span>
        </button>
      </div>

      <div className="bg-white/95 rounded-3xl border border-slate-200 shadow-xl p-6 sm:p-10 space-y-6">
        {/* Header with Active Problem Visual */}
        <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-orange-50 text-orange-700 text-[11px] font-extrabold uppercase tracking-wider mb-2 border border-orange-200">
              OFFICIAL GRIEVANCE PORTAL
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
              Register a Complaint
            </h1>
            <p className="text-xs text-slate-600 mt-1">
              Broadcasts live to Officer Control &amp; Station Workforce.
            </p>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 p-2 rounded-2xl border border-slate-200 shrink-0">
            <img
              src={getComplaintCategoryImage(category)}
              alt={category}
              className="w-20 h-14 object-cover rounded-xl border border-slate-200"
            />
            <div className="pr-2">
              <span className="text-[10px] font-bold uppercase text-blue-600 block">Issue Preview</span>
              <span className="text-xs font-extrabold text-slate-900 block max-w-[140px] truncate">{category}</span>
            </div>
          </div>
        </div>

        {/* Visual Problem Picker Strip */}
        <div className="space-y-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600 block">
            Select Problem Category
          </span>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {SERVICE_VISUALS.map((item) => {
              const isActive = category === item.complaintCategory;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.complaintCategory)}
                  className={`rounded-xl overflow-hidden border text-left transition cursor-pointer ${
                    isActive
                      ? 'border-blue-600 ring-2 ring-blue-500/30 bg-blue-50'
                      : 'border-slate-200 bg-white hover:border-blue-300'
                  }`}
                >
                  <img src={item.image} alt={item.title} className="w-full h-12 object-cover" />
                  <div className="p-1.5 text-[10px] font-extrabold text-slate-900 truncate text-center">
                    {item.shortTag}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* AI Voice Assistant Trigger Banner */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-md">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-white/15 text-white text-[10px] font-black uppercase tracking-wider border border-white/25">
              <Sparkles className="w-3 h-3 text-amber-300" />
              <span>Fast Voice Mode</span>
            </div>
            <h3 className="text-base font-black text-white">
              🎙️ Speak to AI Railway Sahayak
            </h3>
            <p className="text-xs text-blue-100 max-w-md">
              Speak naturally to classify and send directly to the Officer Control Room.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setIsVoiceAssistantOpen(true)}
            className="w-full sm:w-auto px-5 py-2.5 bg-white hover:bg-blue-50 text-blue-700 rounded-xl text-xs font-black shadow-sm transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
          >
            <Mic className="w-4 h-4 text-orange-600 animate-pulse" />
            <span>Start Voice Chat</span>
          </button>
        </div>

        {/* Quick Presets Bar */}
        <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-2">
          <div className="text-xs font-bold text-slate-800 flex items-center justify-between gap-2 flex-wrap">
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-orange-600" /> Quick Issue Templates
            </span>
            {presetNotice && (
              <span className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                <Check className="w-3 h-3" /> {presetNotice}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {PRESET_TEMPLATES.map((tmpl, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => applyPreset(tmpl)}
                className="px-3 py-1.5 bg-white hover:bg-blue-50 hover:border-blue-400 text-slate-800 border border-slate-200 rounded-xl text-xs font-semibold transition cursor-pointer"
              >
                {tmpl.label}
              </button>
            ))}
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2.5 font-semibold">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" />
            <span>{error}</span>
          </div>
        )}

        {submitting && (
          <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center gap-3">
            <RefreshCw className="w-4 h-4 animate-spin text-blue-600 shrink-0" />
            <span className="font-bold">Broadcasting grievance across Officer &amp; Worker portals...</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Passenger Info Banner */}
          <div className="p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <span className="text-slate-500">Complainant:</span>{' '}
              <strong className="text-slate-900 font-bold">{currentUser.fullName}</strong>
            </div>
            <div className="text-slate-600">
              Email: <span className="font-mono text-slate-900 font-semibold">{currentUser.email}</span> · Mobile:{' '}
              <span className="font-mono tabular-nums text-slate-900 font-semibold">{currentUser.mobile}</span>
            </div>
          </div>

          {/* AI SMART ASSISTANT */}
          <div className="p-5 sm:p-6 rounded-2xl bg-sky-50/70 border border-blue-200 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-blue-200 pb-3">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">AI Smart Evidence Analyzer</h3>
                  <p className="text-[11px] text-slate-600">
                    Upload a photo or record voice to auto-fill your grievance.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAnalyzeWithAI}
                disabled={isAnalyzingAI || (!uploadedImageBase64 && !voiceAudioBase64 && !liveTranscript && !description)}
                className={`px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black transition flex items-center justify-center gap-2 cursor-pointer shadow-xs shrink-0 ${
                  isAnalyzingAI || (!uploadedImageBase64 && !voiceAudioBase64 && !liveTranscript && !description)
                    ? 'opacity-50 cursor-not-allowed'
                    : ''
                }`}
              >
                {isAnalyzingAI ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
                    <span>Analyzing...</span>
                  </>
                ) : (
                  <>
                    <Wand2 className="w-3.5 h-3.5 text-white" />
                    <span>Auto-Fill with AI</span>
                  </>
                )}
              </button>
            </div>

            {aiSuccessBadge && (
              <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] font-bold text-emerald-800">
                {aiSuccessBadge}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Photo Upload */}
              <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <ImageIcon className="w-3.5 h-3.5 text-blue-600" />
                    Photo Evidence
                  </span>
                  <span className="text-[10px] text-slate-500">PNG, JPG</span>
                </div>

                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleImageFileChange}
                  accept="image/*"
                  className="hidden"
                  id="incident-photo-upload"
                />

                {uploadedImageBase64 ? (
                  <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                    <img
                      src={uploadedImageBase64}
                      alt="Incident Evidence"
                      className="w-full h-32 object-cover"
                    />
                    <div className="absolute inset-x-0 bottom-0 bg-slate-900/80 text-white p-2 text-[10px] flex items-center justify-between">
                      <span className="truncate max-w-[180px] font-medium">{imageFileName || 'Photo'}</span>
                      <button
                        type="button"
                        onClick={handleRemoveImage}
                        className="text-red-300 hover:text-white p-1 cursor-pointer"
                        title="Remove image"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-6 border-2 border-dashed border-slate-300 hover:border-blue-500 rounded-xl flex flex-col items-center justify-center gap-1.5 transition text-center hover:bg-blue-50/50 cursor-pointer"
                  >
                    <UploadCloud className="w-6 h-6 text-blue-600" />
                    <span className="text-xs font-bold text-slate-800">Upload Photo</span>
                    <span className="text-[10px] text-slate-500">Coach, tap, AC, or catering</span>
                  </button>
                )}
              </div>

              {/* Voice Recorder */}
              <div className="p-4 bg-white rounded-xl border border-slate-200 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                    <Mic className="w-3.5 h-3.5 text-orange-600" />
                    Voice Note
                  </span>
                  {isRecording && (
                    <span className="flex items-center gap-1 text-[10px] font-black text-red-600 animate-pulse tabular-nums">
                      <span className="w-2 h-2 rounded-full bg-red-600" />
                      REC 00:{recordingSeconds < 10 ? `0${recordingSeconds}` : recordingSeconds}s
                    </span>
                  )}
                </div>

                {isRecording ? (
                  <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-center space-y-2">
                    <div className="w-12 h-12 mx-auto rounded-full bg-red-600 text-white flex items-center justify-center animate-pulse shadow-sm">
                      <Mic className="w-6 h-6" />
                    </div>
                    <p className="text-xs font-bold text-red-800">Listening...</p>
                    {liveTranscript && (
                      <p className="text-[11px] text-slate-700 italic max-h-12 overflow-y-auto bg-white p-2 rounded-lg border border-red-200">
                        "{liveTranscript}"
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={stopVoiceRecording}
                      className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-black transition cursor-pointer inline-flex items-center gap-1.5"
                    >
                      <MicOff className="w-3.5 h-3.5" />
                      <span>Stop</span>
                    </button>
                  </div>
                ) : voiceAudioUrl ? (
                  <div className="space-y-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-800 flex items-center gap-1">
                        <Volume2 className="w-3.5 h-3.5 text-emerald-600" /> Voice Recorded
                      </span>
                      <button
                        type="button"
                        onClick={handleRemoveVoice}
                        className="text-red-600 hover:text-red-700 text-[10px] font-bold flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" /> Remove
                      </button>
                    </div>
                    <audio src={voiceAudioUrl} controls className="w-full h-8" />
                    {liveTranscript && (
                      <p className="text-[10px] text-slate-600 bg-white p-1.5 rounded border border-slate-200 italic">
                        "{liveTranscript}"
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-5 space-y-2">
                    <button
                      type="button"
                      onClick={startVoiceRecording}
                      className="w-12 h-12 mx-auto rounded-full bg-orange-600 hover:bg-orange-700 text-white flex items-center justify-center transition shadow-sm hover:scale-105 cursor-pointer"
                      title="Start voice recording"
                    >
                      <Mic className="w-6 h-6" />
                    </button>
                    <div>
                      <span className="text-xs font-bold text-slate-900 block">Tap Mic to Record</span>
                      <span className="text-[10px] text-slate-500">Speak in English or Hindi</span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {aiAnalysis && (
              <div className="p-4 rounded-xl bg-white border border-blue-200 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-black text-slate-900">AI Classification</span>
                  </div>
                  {aiAnalysis.confidence && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 tabular-nums">
                      Confidence: {aiAnalysis.confidence}
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-1">
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">Category</span>
                    <strong className="text-slate-900 font-bold">{aiAnalysis.category}</strong>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                    <span className="text-[10px] text-slate-500 block">Severity</span>
                    <strong className={`font-bold ${
                      aiAnalysis.severity === 'Urgent' ? 'text-red-600' : aiAnalysis.severity === 'High' ? 'text-orange-600' : 'text-slate-900'
                    }`}>
                      {aiAnalysis.severity}
                    </strong>
                  </div>
                  <div className="p-2 rounded-lg bg-blue-50 border border-blue-200">
                    <span className="text-[10px] text-blue-700 block font-semibold">Specialist</span>
                    <strong className="text-slate-900 font-black">{aiAnalysis.recommendedRole}</strong>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Train Number & PNR */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="complaint-train-number" className="block text-xs font-bold text-slate-700 mb-1.5">
                Train Number or Name <span className="text-orange-600">*</span>
              </label>
              <input
                id="complaint-train-number"
                type="text"
                disabled={submitting}
                value={trainNumber}
                onChange={(e) => setTrainNumber(e.target.value)}
                placeholder="e.g. 12951 / Mumbai Rajdhani"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 transition text-slate-900 placeholder:text-slate-400 disabled:opacity-60"
                required
              />
            </div>

            <div>
              <label htmlFor="complaint-pnr-number" className="block text-xs font-bold text-slate-700 mb-1.5">
                PNR Number <span className="text-slate-400 font-normal">(Optional)</span>
              </label>
              <input
                id="complaint-pnr-number"
                type="text"
                disabled={submitting}
                value={pnrNumber}
                onChange={(e) => setPnrNumber(e.target.value)}
                placeholder="10-digit PNR"
                maxLength={10}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 transition text-slate-900 placeholder:text-slate-400 font-mono tabular-nums disabled:opacity-60"
              />
            </div>
          </div>

          {/* Journey Date & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="complaint-journey-date" className="block text-xs font-bold text-slate-700 mb-1.5">
                Journey Date <span className="text-orange-600">*</span>
              </label>
              <input
                id="complaint-journey-date"
                type="date"
                disabled={submitting}
                value={journeyDate}
                onChange={(e) => setJourneyDate(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 transition text-slate-900 disabled:opacity-60"
                required
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="complaint-category" className="block text-xs font-bold text-slate-700">
                  Grievance Category <span className="text-orange-600">*</span>
                </label>
                {aiAnalysis?.recommendedRole && (
                  <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
                    {aiAnalysis.recommendedRole}
                  </span>
                )}
              </div>
              <select
                id="complaint-category"
                disabled={submitting}
                value={category}
                onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 transition text-slate-900 disabled:opacity-60"
                required
              >
                {ALLOWED_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Severity & Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="complaint-severity" className="block text-xs font-bold text-slate-700 mb-1.5">
                Severity Level
              </label>
              <select
                id="complaint-severity"
                disabled={submitting}
                value={severity}
                onChange={(e) => setSeverity(e.target.value as any)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 transition text-slate-900 disabled:opacity-60 font-semibold"
              >
                <option value="Urgent">🚨 Urgent - Safety / Medical</option>
                <option value="High">⚡ High - AC / Washroom Leak</option>
                <option value="Medium">⚖️ Medium - Standard Defect</option>
                <option value="Low">ℹ️ Low - Feedback</option>
              </select>
            </div>

            <div>
              <label htmlFor="complaint-coach-location" className="block text-xs font-bold text-slate-700 mb-1.5">
                Coach &amp; Berth Location
              </label>
              <input
                id="complaint-coach-location"
                type="text"
                disabled={submitting}
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Coach B3, Berth 24"
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 transition text-slate-900 placeholder:text-slate-400 disabled:opacity-60"
              />
            </div>
          </div>

          {/* Subject */}
          <div>
            <label htmlFor="complaint-subject" className="block text-xs font-bold text-slate-700 mb-1.5">
              Subject <span className="text-orange-600">*</span>
            </label>
            <input
              id="complaint-subject"
              type="text"
              disabled={submitting}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="Brief summary of the issue"
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 transition text-slate-900 placeholder:text-slate-400 disabled:opacity-60"
              required
            />
          </div>

          {/* Description */}
          <div>
            <label htmlFor="complaint-description" className="block text-xs font-bold text-slate-700 mb-1.5">
              Description <span className="text-orange-600">*</span>
            </label>
            <textarea
              id="complaint-description"
              rows={4}
              disabled={submitting}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe the problem and exact coach location..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-600 transition text-slate-900 placeholder:text-slate-400 disabled:opacity-60"
              required
            />
          </div>

          {/* Submission Bar */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-200">
            <button
              type="button"
              disabled={submitting}
              onClick={() => onNavigate('user-dashboard')}
              className="px-5 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-xs font-bold rounded-xl transition cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`px-6 py-3 bg-gradient-to-r from-blue-600 to-orange-600 hover:from-blue-700 hover:to-orange-700 text-white font-black text-xs rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer ${
                submitting ? 'opacity-70 cursor-not-allowed' : ''
              }`}
            >
              {submitting ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin text-white" />
                  <span>Submitting...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5 text-white" />
                  <span>Submit Grievance</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>

      {isVoiceAssistantOpen && (
        <AIVoiceAssistantModal
          currentUser={currentUser}
          isOpen={isVoiceAssistantOpen}
          onClose={() => {
            setIsVoiceAssistantOpen(false);
            if (pendingVoiceComplaint) {
              setSubmittedComplaint(pendingVoiceComplaint);
              setPendingVoiceComplaint(null);
            }
          }}
          onSubmitGrievance={onSubmitComplaint}
          onComplaintCreated={(created) => {
            setPendingVoiceComplaint(created);
          }}
        />
      )}
    </div>
  );
};
