import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  X,
  Bot,
  Radio,
  Send,
  Train,
  Check,
  RefreshCw,
  Clock,
} from 'lucide-react';
import { Complaint, ComplaintCategory, AIComplaintAnalysis, User } from '../types';

interface AIVoiceAssistantModalProps {
  currentUser: User;
  isOpen: boolean;
  onClose: () => void;
  onSubmitGrievance: (
    newComplaint: Omit<Complaint, 'id' | 'complaintId' | 'createdAt' | 'updatedAt'>
  ) => Promise<Complaint> | Complaint;
  onComplaintCreated?: (complaint: Complaint) => void;
}

const VOICE_SCENARIOS = [
  {
    title: '💧 Washroom Leakage',
    spokenText: 'I am on train 12951 in coach B3 berth 24. The washroom flush is leaking water across the floor. Please send a plumber.',
    train: '12951 / Mumbai Rajdhani',
    coach: 'Coach B3, Berth 24',
  },
  {
    title: '⚡ AC & Charging Socket',
    spokenText: 'I am in Coach C2 berth 18 on train 22436 Vande Bharat. The AC is not cooling and charging socket is dead.',
    train: '22436 / Vande Bharat',
    coach: 'Coach C2, Berth 18',
  },
  {
    title: '🍱 Food Quality Defect',
    spokenText: 'I am on train 12002 Bhopal Shatabdi in coach C4 seat 12. Dinner served by pantry was cold and unsealed.',
    train: '12002 / Bhopal Shatabdi',
    coach: 'Coach C4, Seat 12',
  },
  {
    title: '🧹 Coach Housekeeping',
    spokenText: 'I am in Coach S4 berth 52 on train 12259. Dustbin is overflowing and corridor needs cleaning.',
    train: '12259 / Sealdah Duronto',
    coach: 'Coach S4, Berth 52',
  },
];

export const AIVoiceAssistantModal: React.FC<AIVoiceAssistantModalProps> = ({
  currentUser,
  isOpen,
  onClose,
  onSubmitGrievance,
  onComplaintCreated,
}) => {
  const [isListening, setIsListening] = useState(false);
  const [speechTranscript, setSpeechTranscript] = useState('');
  const [trainInfo, setTrainInfo] = useState('12951 / Mumbai Rajdhani Express');
  const [coachBerth, setCoachBerth] = useState('Coach B3, Berth 24');
  const [aiAnalyzing, setAiAnalyzing] = useState(false);
  const [aiResponseText, setAiResponseText] = useState<string | null>(null);
  const [aiAnalysisResult, setAiAnalysisResult] = useState<AIComplaintAnalysis | null>(null);
  const [createdComplaint, setCreatedComplaint] = useState<Complaint | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [isSpeakingBack, setIsSpeakingBack] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [micStatusNote, setMicStatusNote] = useState<string | null>(null);
  const [canSubmitDirectFallback, setCanSubmitDirectFallback] = useState(false);

  const recognitionRef = useRef<any>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioStreamRef = useRef<MediaStream | null>(null);
  const voiceAudioBase64Ref = useRef<string | null>(null);
  const voiceMimeTypeRef = useRef<string>('audio/webm');
  const audioReadyPromiseRef = useRef<Promise<string | null> | null>(null);
  const speechTranscriptRef = useRef<string>('');
  const timerRef = useRef<any>(null);

  const updateTranscript = (val: string) => {
    speechTranscriptRef.current = val;
    setSpeechTranscript(val);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (recognitionRef.current) {
        try { recognitionRef.current.stop(); } catch (e) {}
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
        try { mediaRecorderRef.current.stop(); } catch (e) {}
      }
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  if (!isOpen) return null;

  const speakAIResponse = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'en-IN';
      utterance.rate = 1.0;
      utterance.pitch = 1.0;
      utterance.onstart = () => setIsSpeakingBack(true);
      utterance.onend = () => setIsSpeakingBack(false);
      utterance.onerror = () => setIsSpeakingBack(false);
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      setIsSpeakingBack(false);
    }
  };

  const handleStartListening = async () => {
    setErrorMessage(null);
    setMicStatusNote(null);
    setCanSubmitDirectFallback(false);
    updateTranscript('');
    setAiResponseText(null);
    setAiAnalysisResult(null);
    setCreatedComplaint(null);
    setRecordingSeconds(0);
    voiceAudioBase64Ref.current = null;
    audioChunksRef.current = [];
    audioReadyPromiseRef.current = null;

    let startedAnyCapture = false;

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia && typeof MediaRecorder !== 'undefined') {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        audioStreamRef.current = stream;
        const mime = MediaRecorder.isTypeSupported('audio/webm')
          ? 'audio/webm'
          : MediaRecorder.isTypeSupported('audio/mp4')
          ? 'audio/mp4'
          : 'audio/ogg';
        voiceMimeTypeRef.current = mime;

        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;

        audioReadyPromiseRef.current = new Promise<string | null>((resolve) => {
          recorder.ondataavailable = (event) => {
            if (event.data && event.data.size > 0) {
              audioChunksRef.current.push(event.data);
            }
          };

          recorder.onstop = () => {
            stream.getTracks().forEach((track) => track.stop());
            audioStreamRef.current = null;
            if (audioChunksRef.current.length === 0) {
              resolve(null);
              return;
            }
            const audioBlob = new Blob(audioChunksRef.current, { type: mime });
            const reader = new FileReader();
            reader.onloadend = () => {
              const base64 = typeof reader.result === 'string' ? reader.result : null;
              voiceAudioBase64Ref.current = base64;
              resolve(base64);
            };
            reader.onerror = () => resolve(null);
            reader.readAsDataURL(audioBlob);
          };
        });

        recorder.start(250);
        startedAnyCapture = true;
      } catch (micErr) {
        console.warn('MediaRecorder warning:', micErr);
      }
    }

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (SpeechRecognition) {
      try {
        const recognition = new SpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-IN';

        recognition.onresult = (event: any) => {
          const segments: string[] = [];
          for (let i = 0; i < event.results.length; i++) {
            const seg = event.results[i]?.[0]?.transcript;
            if (seg) segments.push(seg.trim());
          }
          updateTranscript(segments.join(' ').trim());
        };

        recognition.onerror = (e: any) => {
          if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
            if (!startedAnyCapture) {
              setMicStatusNote('Microphone permission denied. Type below or pick a quick scenario.');
            }
          } else if (startedAnyCapture) {
            setMicStatusNote('Recording audio directly for AI processing.');
          }
        };

        recognition.start();
        recognitionRef.current = recognition;
        startedAnyCapture = true;
      } catch (err: any) {
        console.warn('Speech recognition start failed:', err);
      }
    }

    if (!startedAnyCapture) {
      setMicStatusNote('Microphone unavailable. Type your issue below or pick a quick scenario.');
    }

    setIsListening(true);
    timerRef.current = setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);
  };

  const registerComplaintRecord = async (
    spokenText: string,
    analysis: AIComplaintAnalysis,
    audioDataUrl?: string | null
  ) => {
    const railMadadRef = `RM-2026-${Math.floor(100000 + Math.random() * 900000)}`;
    const resolvedPriority =
      analysis.severity === 'Urgent'
        ? 'Emergency'
        : analysis.severity === 'High'
        ? 'High'
        : analysis.severity === 'Low'
        ? 'Low'
        : 'Medium';

    const safeVoiceUrl =
      audioDataUrl && audioDataUrl.length < 2_500_000 ? audioDataUrl : undefined;

    const complaintData: Omit<Complaint, 'id' | 'complaintId' | 'createdAt' | 'updatedAt'> = {
      userId: currentUser.id || 1,
      passengerName: currentUser.fullName || 'Passenger',
      passengerEmail: currentUser.email || 'passenger@railcare.gov.in',
      passengerMobile: currentUser.mobile || '9876543210',
      trainNumber: trainInfo.trim() || '12951 / Express',
      journeyDate: new Date().toISOString().slice(0, 10),
      category: (analysis.category as ComplaintCategory) || 'Cleanliness',
      subject: analysis.subject || 'Voice Registered Grievance',
      description: `${spokenText} (AI Classification: ${analysis.category} · Recommended: ${analysis.recommendedRole})`,
      location: coachBerth.trim() || 'Coach / Berth',
      status: 'Pending',
      severity: analysis.severity || 'High',
      priority: resolvedPriority,
      railMadadRef,
      slaMinutesRemaining: 120,
      voiceUrl: safeVoiceUrl,
      aiAnalysis: analysis,
    };

    const created = await Promise.resolve(onSubmitGrievance(complaintData));
    setCreatedComplaint(created);
    onComplaintCreated?.(created);
  };

  const handleStopListeningAndProcess = async (textOverride?: string) => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (recognitionRef.current) {
      try { recognitionRef.current.stop(); } catch (e) {}
    }

    let capturedAudio: string | null = voiceAudioBase64Ref.current;
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      try {
        mediaRecorderRef.current.stop();
        if (audioReadyPromiseRef.current) {
          capturedAudio = await Promise.race([
            audioReadyPromiseRef.current,
            new Promise<string | null>((resolve) => setTimeout(() => resolve(voiceAudioBase64Ref.current), 1000)),
          ]);
        }
      } catch (e) {}
    }

    setIsListening(false);

    const spokenText = (textOverride ?? speechTranscriptRef.current).trim();
    if (!spokenText && !capturedAudio) {
      setErrorMessage('No voice audio or text detected. Speak, type below, or pick a scenario.');
      return;
    }

    setAiAnalyzing(true);
    setErrorMessage(null);
    setCanSubmitDirectFallback(false);

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000);

    try {
      const res = await fetch('/api/analyze-complaint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          voiceText: spokenText || undefined,
          voiceBase64: !textOverride && !spokenText ? capturedAudio || undefined : undefined,
          voiceMimeType: voiceMimeTypeRef.current,
          notes: `Train: ${trainInfo}, Coach/Berth: ${coachBerth}`,
        }),
      });

      const rawText = await res.text();
      let data: any = null;
      try {
        data = rawText ? JSON.parse(rawText) : null;
      } catch {
        data = null;
      }

      if (!res.ok || !data?.success || !data?.analysis) {
        const serverMsg =
          data?.message ||
          (res.status === 504
            ? 'AI server timed out. Try again or submit directly.'
            : 'AI analysis could not complete right now.');
        setErrorMessage(serverMsg);
        setCanSubmitDirectFallback(Boolean(spokenText || capturedAudio));
        return;
      }

      const analysis: AIComplaintAnalysis = data.analysis;
      const effectiveSpoken = spokenText || analysis.transcribedText || 'Voice grievance recorded by passenger';
      if (!spokenText && analysis.transcribedText) {
        updateTranscript(analysis.transcribedText);
      }

      setAiAnalysisResult(analysis);

      const aiReply = `Grievance understood: ${analysis.subject}. Classified as ${analysis.severity} priority and transmitted to Officer Control.`;
      setAiResponseText(aiReply);
      speakAIResponse(aiReply);

      await registerComplaintRecord(effectiveSpoken, analysis, !textOverride ? capturedAudio : null);
    } catch (err: any) {
      console.error('Error processing voice complaint:', err);
      if (err?.name === 'AbortError') {
        setErrorMessage('AI analysis timed out. Try again or submit directly.');
      } else {
        setErrorMessage('Unable to reach Railway AI server. You can submit directly below.');
      }
      setCanSubmitDirectFallback(Boolean(spokenText || capturedAudio));
    } finally {
      clearTimeout(timeoutId);
      setAiAnalyzing(false);
    }
  };

  const handleDirectSubmitWithoutAI = async () => {
    const spokenText = speechTranscriptRef.current.trim();
    const audioData = voiceAudioBase64Ref.current;
    if (!spokenText && !audioData) return;
    const effectiveText = spokenText || 'Passenger recorded a voice grievance audio note.';
    setAiAnalyzing(true);
    setErrorMessage(null);
    setCanSubmitDirectFallback(false);

    try {
      const fallbackAnalysis: AIComplaintAnalysis = {
        category: 'Cleanliness',
        subject: effectiveText.slice(0, 72),
        description: effectiveText,
        severity: 'High',
        recommendedRole: 'Coach Cleaning & Housekeeping Worker',
        locationHint: coachBerth,
        confidence: 'Direct Voice Submission',
        transcribedText: spokenText || undefined,
      };
      setAiAnalysisResult(fallbackAnalysis);
      const reply = 'Grievance recorded and sent to the Railway Officer Control Room.';
      setAiResponseText(reply);
      speakAIResponse(reply);
      await registerComplaintRecord(effectiveText, fallbackAnalysis, audioData);
    } catch (err) {
      setErrorMessage('Failed to save grievance. Please try again.');
    } finally {
      setAiAnalyzing(false);
    }
  };

  const handlePickScenario = (scenario: typeof VOICE_SCENARIOS[0]) => {
    updateTranscript(scenario.spokenText);
    setTrainInfo(scenario.train);
    setCoachBerth(scenario.coach);
    handleStopListeningAndProcess(scenario.spokenText);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/55 overflow-y-auto p-3 sm:p-6">
      <div className="min-h-full flex items-center justify-center">
        <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full p-5 sm:p-8 space-y-5 relative my-4">
          <button
            onClick={onClose}
            aria-label="Close voice assistant"
            className="absolute top-4 right-4 sm:top-5 sm:right-5 text-slate-400 hover:text-slate-900 p-2 rounded-full hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex items-center gap-3 pr-10">
            <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600 shadow-xs shrink-0">
              <Bot className="w-6 h-6 text-blue-600" />
            </div>

            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 text-[10px] font-black uppercase tracking-wider border border-blue-200">
                <Sparkles className="w-3 h-3 text-blue-600" />
                <span>AI Voice Assistant</span>
              </div>
              <h2 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight">
                Speak Your Grievance
              </h2>
            </div>
          </div>

          {/* 3-Step Coordination Flow */}
          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div
                className={`p-2.5 rounded-xl border flex flex-col justify-between ${
                  createdComplaint
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-white border-blue-200 text-slate-900'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-black text-[11px]">1. Passenger Voice</span>
                  {createdComplaint ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Radio className="w-3.5 h-3.5 text-blue-600" />}
                </div>
                <p className="text-[10px] text-slate-600">AI analyzes issue</p>
              </div>

              <div
                className={`p-2.5 rounded-xl border flex flex-col justify-between ${
                  createdComplaint
                    ? 'bg-amber-50 border-amber-300 text-amber-800 animate-pulse'
                    : 'bg-white border-slate-200 text-slate-600'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-black text-[11px]">2. Officer Control</span>
                  <Clock className="w-3.5 h-3.5 text-amber-600" />
                </div>
                <p className="text-[10px] text-slate-500">Approves worker</p>
              </div>

              <div className="p-2.5 rounded-xl border bg-white border-slate-200 text-slate-600 flex flex-col justify-between">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-black text-[11px]">3. Gig Worker</span>
                  <Train className="w-3.5 h-3.5 text-blue-600" />
                </div>
                <p className="text-[10px] text-slate-500">Dispatched to coach</p>
              </div>
            </div>
          </div>

          {!createdComplaint && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div>
                  <label htmlFor="voice-train-info" className="font-bold text-slate-700 block mb-1">Train Number / Name</label>
                  <input
                    id="voice-train-info"
                    type="text"
                    value={trainInfo}
                    onChange={(e) => setTrainInfo(e.target.value)}
                    className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-blue-600"
                    placeholder="e.g. 12951 / Mumbai Rajdhani"
                  />
                </div>

                <div>
                  <label htmlFor="voice-coach-berth" className="font-bold text-slate-700 block mb-1">Coach &amp; Berth</label>
                  <input
                    id="voice-coach-berth"
                    type="text"
                    value={coachBerth}
                    onChange={(e) => setCoachBerth(e.target.value)}
                    className="w-full px-3 py-2 bg-white rounded-xl border border-slate-300 text-slate-900 font-bold focus:outline-none focus:ring-2 focus:ring-blue-600"
                    placeholder="e.g. Coach B3, Berth 24"
                  />
                </div>
              </div>

              {/* Microphone Area */}
              <div className="bg-sky-50/60 border-2 border-dashed border-blue-300 rounded-3xl p-5 sm:p-6 text-center space-y-4">
                <div className="relative inline-block">
                  {isListening && (
                    <>
                      <span className="absolute -inset-3 rounded-full bg-red-500/25 animate-ping pointer-events-none" />
                      <span className="absolute -inset-6 rounded-full bg-red-500/15 animate-pulse pointer-events-none" />
                    </>
                  )}

                  <button
                    type="button"
                    onClick={isListening ? () => handleStopListeningAndProcess() : handleStartListening}
                    disabled={aiAnalyzing}
                    aria-label={isListening ? 'Stop recording and process' : 'Start microphone'}
                    className={`w-20 h-20 rounded-full flex items-center justify-center transition-all shadow-md cursor-pointer relative z-10 ${
                      isListening
                        ? 'bg-red-600 text-white ring-4 ring-red-500/30'
                        : 'bg-white hover:bg-orange-50 text-orange-600 border-2 border-orange-500'
                    }`}
                  >
                    {isListening ? (
                      <MicOff className="w-8 h-8 animate-pulse text-white" />
                    ) : (
                      <Mic className="w-8 h-8 text-orange-600" />
                    )}
                  </button>
                </div>

                <div>
                  <h4 className="text-sm font-black text-slate-900 tabular-nums">
                    {isListening ? `Listening... (${recordingSeconds}s) — Tap to Send` : 'Tap Microphone to Speak'}
                  </h4>
                  <p className="text-xs text-slate-600 mt-1 max-w-sm mx-auto">
                    {isListening
                      ? 'Describe your issue clearly and tap mic when finished.'
                      : 'Speak naturally or type your issue below.'}
                  </p>
                  {micStatusNote && (
                    <p className="text-[11px] text-blue-700 mt-1.5 font-semibold">{micStatusNote}</p>
                  )}
                </div>

                <div className="min-h-[50px] bg-white rounded-2xl p-3 border border-slate-200 text-xs text-left">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block mb-1">
                    Transcript:
                  </span>
                  {speechTranscript ? (
                    <p className="text-slate-900 font-medium italic">"{speechTranscript}"</p>
                  ) : (
                    <p className="text-slate-400 italic">
                      {isListening ? 'Recording audio...' : 'Waiting for voice input...'}
                    </p>
                  )}
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={speechTranscript}
                    onChange={(e) => updateTranscript(e.target.value)}
                    aria-label="Type voice grievance fallback"
                    placeholder="Or type your complaint..."
                    className="flex-1 px-3.5 py-2 bg-white rounded-xl border border-slate-300 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                  <button
                    type="button"
                    onClick={() => handleStopListeningAndProcess()}
                    disabled={(!speechTranscript.trim() && !isListening) || aiAnalyzing}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition disabled:opacity-40 cursor-pointer flex items-center gap-1.5 shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-[11px] font-bold text-slate-600 block">
                  Quick Spoken Scenarios:
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {VOICE_SCENARIOS.map((sc, i) => (
                    <button
                      type="button"
                      key={i}
                      onClick={() => handlePickScenario(sc)}
                      disabled={aiAnalyzing}
                      className="p-2.5 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-400 rounded-xl text-left transition cursor-pointer space-y-1 text-xs"
                    >
                      <div className="font-black text-slate-900">{sc.title}</div>
                      <div className="text-[11px] text-slate-600 truncate">"{sc.spokenText}"</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {aiAnalyzing && (
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-6 text-center space-y-3">
              <RefreshCw className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
              <h4 className="text-sm font-black text-slate-900">Analyzing Spoken Grievance...</h4>
              <p className="text-xs text-slate-600">Classifying category and broadcasting live to Officer &amp; Worker portals.</p>
            </div>
          )}

          {createdComplaint && (
            <div className="space-y-5">
              <div className="bg-emerald-50 border border-emerald-200 rounded-3xl p-6 text-center space-y-3">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-white border border-emerald-200 text-emerald-600 flex items-center justify-center shadow-xs">
                  <CheckCircle2 className="w-8 h-8 text-emerald-600" />
                </div>

                <div className="inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-white text-emerald-700 text-[10px] font-black uppercase tracking-wider border border-emerald-200">
                  Sent to Officer Control &amp; Workforce
                </div>

                <h3 className="text-xl font-black text-slate-900 tabular-nums">
                  Grievance #{createdComplaint.complaintId} Live!
                </h3>

                {createdComplaint.railMadadRef && (
                  <div className="inline-block font-mono text-[11px] font-bold text-blue-700 bg-white border border-blue-200 px-2.5 py-0.5 rounded tabular-nums">
                    RailMadad Ref: {createdComplaint.railMadadRef}
                  </div>
                )}

                <p className="text-xs text-slate-700 max-w-md mx-auto">
                  Analyzed and synced live to Officer Control for worker assignment.
                </p>
              </div>

              {aiAnalysisResult && (
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 text-xs space-y-2.5">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <span className="font-bold text-slate-600 uppercase tracking-wider text-[10px]">
                      AI Redressal Summary
                    </span>
                    <span className="font-bold text-blue-700 bg-white border border-blue-200 px-2 py-0.5 rounded text-[10px] tabular-nums">
                      {aiAnalysisResult.confidence || '94% Confidence'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="font-black text-slate-900 text-sm">{aiAnalysisResult.subject}</div>
                    <div className="text-slate-700 leading-relaxed">{aiAnalysisResult.description}</div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-slate-200 text-[11px]">
                    <div>
                      <span className="text-slate-500 block">Category:</span>
                      <strong className="text-slate-900">{aiAnalysisResult.category}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Priority:</span>
                      <strong className="text-orange-600">{aiAnalysisResult.severity}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500 block">Specialist:</span>
                      <strong className="text-blue-700">{aiAnalysisResult.recommendedRole}</strong>
                    </div>
                  </div>

                  {aiResponseText && (
                    <div className="bg-white p-2.5 rounded-xl border border-slate-200 flex items-center justify-between gap-2 mt-2">
                      <div className="flex items-center gap-2 text-slate-700">
                        <Volume2 className={`w-4 h-4 text-blue-600 shrink-0 ${isSpeakingBack ? 'animate-pulse' : ''}`} />
                        <span className="italic text-[11px]">"{aiResponseText}"</span>
                      </div>
                      <button
                        type="button"
                        onClick={() => speakAIResponse(aiResponseText)}
                        className="px-2.5 py-1 bg-slate-100 hover:bg-blue-50 border border-slate-200 text-slate-800 rounded text-[10px] font-bold shrink-0 cursor-pointer"
                      >
                        Replay
                      </button>
                    </div>
                  )}
                </div>
              )}

              <div className="flex flex-col sm:flex-row items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="w-full sm:flex-1 py-3 bg-gradient-to-r from-blue-600 to-orange-600 hover:from-blue-700 hover:to-orange-700 text-white rounded-xl text-xs font-black shadow-xs transition cursor-pointer text-center"
                >
                  Track Complaint Live
                </button>

                <button
                  type="button"
                  onClick={() => {
                    setCreatedComplaint(null);
                    updateTranscript('');
                    setAiResponseText(null);
                    setAiAnalysisResult(null);
                    setErrorMessage(null);
                    setCanSubmitDirectFallback(false);
                  }}
                  className="w-full sm:w-auto px-4 py-3 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 rounded-xl text-xs font-bold transition cursor-pointer"
                >
                  New Voice Complaint
                </button>
              </div>
            </div>
          )}

          {errorMessage && (
            <div className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs space-y-2.5">
              <div className="flex items-start gap-2 font-semibold">
                <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                <span>{errorMessage}</span>
              </div>
              {canSubmitDirectFallback && (
                <div className="flex flex-wrap items-center gap-2 pl-6">
                  <button
                    type="button"
                    onClick={handleDirectSubmitWithoutAI}
                    disabled={aiAnalyzing}
                    className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-[11px] font-black transition cursor-pointer"
                  >
                    Submit Directly to Officer Control
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
