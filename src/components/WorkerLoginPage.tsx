import React, { useState, useRef, useEffect } from 'react';
import { ViewMode, Worker } from '../types';
import { getWorkerSkillImage } from '../data/serviceVisuals';
import {
  Briefcase,
  ArrowLeft,
  AlertCircle,
  Eye,
  EyeOff,
  Camera,
  Train,
  UserPlus,
} from 'lucide-react';

interface WorkerLoginPageProps {
  onWorkerLogin: (
    email: string,
    password: string,
    photo?: string
  ) => Promise<{ success: boolean; message: string; worker?: Worker }> | { success: boolean; message: string; worker?: Worker };
  onNavigate: (view: ViewMode) => void;
  onBack?: () => void;
}

const DEMO_WORKER_PROFILES = [
  {
    workerId: 'WRK-101',
    name: 'Ramesh Kumar Verma',
    role: 'AC & Electrician',
    station: 'NDLS',
    email: 'ramesh.verma@worker.railcare.gov.in',
    mobile: '9871122334',
    photo: getWorkerSkillImage('Coach Electrician & AC Technician'),
  },
  {
    workerId: 'WRK-102',
    name: 'Suresh Babu Patil',
    role: 'Sanitation & Plumber',
    station: 'CSMT',
    email: 'suresh.patil@worker.railcare.gov.in',
    mobile: '9820033445',
    photo: getWorkerSkillImage('Railway Coach Plumber & Sanitation Worker'),
  },
  {
    workerId: 'WRK-103',
    name: 'Anand Mohan Rao',
    role: 'Mechanical Fitter',
    station: 'PUNE',
    email: 'anand.rao@worker.railcare.gov.in',
    mobile: '9448855667',
    photo: getWorkerSkillImage('Coach Mechanical Technician'),
  },
  {
    workerId: 'WRK-104',
    name: 'Pooja Sunita Devi',
    role: 'OBHS Housekeeping',
    station: 'HWH',
    email: 'pooja.devi@worker.railcare.gov.in',
    mobile: '9830044556',
    photo: getWorkerSkillImage('Coach Cleaning & Housekeeping Worker'),
  },
];

export const WorkerLoginPage: React.FC<WorkerLoginPageProps> = ({
  onWorkerLogin,
  onNavigate,
  onBack,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [verificationPhoto, setVerificationPhoto] = useState<string>(DEMO_WORKER_PROFILES[0].photo);
  const [photoError, setPhotoError] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, []);

  const stopCameraStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const startCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Camera access is not supported here. Please use file upload.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } },
        audio: false,
      });
      mediaStreamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
      }
      setIsCameraActive(true);
    } catch {
      setCameraError('Could not access camera. Please allow camera permissions or upload an image.');
      setIsCameraActive(false);
    }
  };

  const captureCameraPhoto = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 480;
    canvas.height = video.videoHeight || 360;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      setVerificationPhoto(canvas.toDataURL('image/jpeg', 0.78));
      setPhotoError(false);
      stopCameraStream();
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }
    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result;
      if (typeof result === 'string') {
        setVerificationPhoto(result);
        setPhotoError(false);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectDemoWorker = async (prof: typeof DEMO_WORKER_PROFILES[0], autoLogin = false) => {
    setEmail(prof.workerId);
    setPassword('Worker@1234');
    if (prof.photo) {
      setVerificationPhoto(prof.photo);
      setPhotoError(false);
    }
    setError(null);

    if (autoLogin) {
      setLoading(true);
      try {
        const res = await onWorkerLogin(prof.workerId, 'Worker@1234', prof.photo || verificationPhoto);
        if (!res.success) {
          setError(res.message);
        }
      } catch (err: any) {
        setError(err?.message || 'Worker sign in failed.');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const cleanIdentifier = email.trim();
    if (!cleanIdentifier || !password.trim()) {
      setError('Please provide your Worker ID / registered email and password.');
      return;
    }

    setLoading(true);
    try {
      const res = await onWorkerLogin(cleanIdentifier, password, verificationPhoto);
      if (!res.success) {
        setError(res.message);
      }
    } catch (err: any) {
      setError(err?.message || 'Worker login failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 sm:py-10">
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={onBack || (() => onNavigate('landing'))}
          className="inline-flex items-center gap-2 text-xs font-bold text-slate-700 hover:text-blue-700 bg-white px-3.5 py-2 rounded-xl border border-slate-200 transition cursor-pointer shadow-xs"
        >
          <ArrowLeft className="w-4 h-4 text-blue-600" />
          <span>Back</span>
        </button>

        <div className="flex items-center gap-2 text-xs font-semibold bg-white/90 px-3 py-1.5 rounded-xl border border-slate-200">
          <span className="text-slate-600">New worker?</span>
          <button
            onClick={() => onNavigate('worker-register')}
            className="text-blue-700 underline hover:text-blue-800 font-bold cursor-pointer"
          >
            Create Worker Profile
          </button>
        </div>
      </div>

      <div className="bg-white/95 rounded-3xl border border-slate-200 shadow-sm p-6 sm:p-10 max-w-2xl mx-auto">
        <div className="flex items-center gap-2.5 mb-2">
          <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
            <Train className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[11px] font-black tracking-wider uppercase">
              <span className="text-blue-700">VYOM</span> <span className="text-orange-600">RATH</span>
            </span>
            <span className="text-xs text-slate-500 font-medium ml-2">· Worker Duty Hub</span>
          </div>
        </div>

        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-2">
          Worker Sign In
        </h1>
        <p className="text-xs text-slate-600 mt-1 mb-6">
          Sign in to receive live passenger complaints and officer assignments.
        </p>

        {/* Quick Demo Worker Login */}
        <div className="mb-6 p-4 rounded-2xl bg-blue-50/80 border border-blue-200 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
              Quick Demo Worker Login
            </span>
            <span className="text-[10px] text-blue-700 font-bold">1-Click Access</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {DEMO_WORKER_PROFILES.map((prof) => {
              const isSelected = email === prof.workerId || email.toLowerCase() === prof.email.toLowerCase();
              return (
                <div
                  key={prof.workerId}
                  className={`p-2.5 rounded-xl border transition flex items-center justify-between gap-2 ${
                    isSelected
                      ? 'bg-white border-blue-500 shadow-2xs'
                      : 'bg-white/90 border-slate-200 hover:border-blue-400'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="font-bold text-xs text-slate-900 flex items-center gap-1.5">
                      <span className="truncate">{prof.name}</span>
                      <span className="text-[10px] px-1.5 py-0.5 bg-blue-50 border border-blue-200 rounded text-blue-700 font-mono shrink-0">
                        {prof.workerId}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-500 truncate">
                      {prof.role} · {prof.station}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleSelectDemoWorker(prof, true)}
                    className="shrink-0 px-2.5 py-1 bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold rounded-lg transition cursor-pointer"
                  >
                    Sign In
                  </button>
                </div>
              );
            })}
          </div>
        </div>

        {error && (
          <div className="mb-6 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs space-y-2">
            <div className="flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 mt-0.5" />
              <span className="font-semibold">{error}</span>
            </div>
            <div className="pt-2 border-t border-rose-200 flex flex-wrap items-center gap-2 justify-between">
              <button
                type="button"
                onClick={() => handleSelectDemoWorker(DEMO_WORKER_PROFILES[0], true)}
                className="inline-flex items-center gap-1 px-2.5 py-1 bg-orange-600 hover:bg-orange-700 text-white font-bold rounded-lg text-[11px] transition cursor-pointer"
              >
                Use Demo (WRK-101)
              </button>
              <button
                type="button"
                onClick={() => onNavigate('worker-register')}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-white hover:bg-slate-50 text-slate-800 font-bold rounded-lg text-[11px] border border-slate-300 transition cursor-pointer"
              >
                <UserPlus className="w-3.5 h-3.5 text-blue-600" />
                <span>Register as Worker</span>
              </button>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="worker-login-id" className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
              Worker ID, Email, or Mobile <span className="text-rose-600">*</span>
            </label>
            <input
              id="worker-login-id"
              type="text"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. WRK-101 or email"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="worker-login-password" className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Password <span className="text-rose-600">*</span>
              </label>
              <span className="text-[10px] text-slate-500">
                Demo: <span className="font-mono font-bold text-blue-700">Worker@1234</span>
              </span>
            </div>
            <div className="relative">
              <input
                id="worker-login-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter worker password"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-2.5 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Duty Check-in Photo */}
          <div className="pt-2 border-t border-slate-200 space-y-2">
            <div className="flex items-center justify-between">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                Duty Verification Photo
              </label>
              <span className="text-[10px] font-bold text-emerald-700">Active Check-In</span>
            </div>

            {isCameraActive && (
              <div className="rounded-xl border border-blue-300 bg-slate-50 p-3 space-y-3">
                <div className="relative rounded-lg overflow-hidden aspect-video bg-slate-900 flex items-center justify-center">
                  <video ref={videoRef} playsInline muted className="w-full h-full object-cover" />
                </div>
                <div className="flex justify-between items-center">
                  <button type="button" onClick={stopCameraStream} className="px-3 py-1.5 text-xs text-slate-600 cursor-pointer">
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={captureCameraPhoto}
                    className="px-4 py-1.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg cursor-pointer"
                  >
                    Capture
                  </button>
                </div>
              </div>
            )}

            {cameraError && (
              <p className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 p-2 rounded-lg">{cameraError}</p>
            )}

            <div className="flex items-center gap-3">
              {photoError ? (
                <div className="w-12 h-12 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-700 font-black text-sm">
                  ID
                </div>
              ) : (
                <img
                  src={verificationPhoto}
                  alt="Selected verification photo"
                  onError={() => setPhotoError(true)}
                  className="w-12 h-12 rounded-xl object-cover border border-slate-300"
                />
              )}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-blue-50 text-slate-800 text-xs font-bold rounded-lg border border-slate-300 flex items-center gap-1.5 cursor-pointer"
                >
                  <Camera className="w-3.5 h-3.5 text-blue-600" />
                  <span>Take Photo</span>
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-2.5 py-1.5 bg-slate-100 hover:bg-blue-50 text-slate-800 text-xs font-bold rounded-lg border border-slate-300 cursor-pointer"
                >
                  Upload File
                </button>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/*"
                  className="hidden"
                />
              </div>
            </div>
          </div>

          <div className="pt-2">
            <button
              type="submit"
              disabled={loading}
              className={`w-full py-3.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-extrabold text-xs rounded-xl transition flex items-center justify-center gap-2 cursor-pointer ${
                loading ? 'opacity-70 cursor-not-allowed' : ''
              }`}
            >
              <Briefcase className="w-4 h-4" />
              <span>{loading ? 'Signing In...' : 'Sign In as Worker'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
