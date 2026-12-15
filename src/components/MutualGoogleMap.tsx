import React, { useState } from 'react';
import {
  MapPin,
  Navigation,
  LocateFixed,
  ExternalLink,
  Compass,
  Train,
  ShieldCheck,
  Layers,
  Clock,
  Radio,
} from 'lucide-react';

interface MutualGoogleMapProps {
  userRole: 'passenger' | 'worker';
  requestId: string;
  trainNumber: string;
  coachNumber?: string;
  seatNumber?: string;
  stationName: string;
  stationCode: string;
  passengerName: string;
  workerName: string;
  workerSkill: string;
  workerStatusText?: string;
  passengerLocation?: {
    latitude: number;
    longitude: number;
    platform?: string;
    coach?: string;
    seat?: string;
    lastUpdated: string;
  };
  workerLocation?: {
    latitude: number;
    longitude: number;
    platform?: string;
    currentStatusText?: string;
    lastUpdated: string;
  };
  onLocationUpdate?: (role: 'passenger' | 'worker', coords: {
    latitude: number;
    longitude: number;
    platform?: string;
    coach?: string;
    seat?: string;
    currentStatusText?: string;
  }) => void;
}

const STATION_COORDINATES: Record<string, { lat: number; lng: number }> = {
  NDLS: { lat: 28.6431, lng: 77.2197 },
  CSMT: { lat: 18.9400, lng: 72.8353 },
  HWH: { lat: 22.5838, lng: 88.3426 },
  MAS: { lat: 13.0827, lng: 80.2757 },
  SBC: { lat: 12.9774, lng: 77.5682 },
  PUNE: { lat: 18.5284, lng: 73.8739 },
  CNB: { lat: 26.4547, lng: 80.3508 },
  BSB: { lat: 25.3284, lng: 82.9860 },
  ADI: { lat: 23.0225, lng: 72.5714 },
};

export const MutualGoogleMap: React.FC<MutualGoogleMapProps> = ({
  userRole,
  requestId,
  trainNumber,
  coachNumber = 'B3',
  seatNumber = 'Berth 24',
  stationName,
  stationCode,
  passengerName,
  workerName,
  workerSkill,
  workerStatusText = 'Approaching coach platform',
  passengerLocation,
  workerLocation,
  onLocationUpdate,
}) => {
  const [mapType, setMapType] = useState<'platform-radar' | 'google-map'>('platform-radar');
  const [isUpdatingLocation, setIsUpdatingLocation] = useState(false);
  const [lastSyncText, setLastSyncText] = useState('Just now');
  const [walkSimulationStep, setWalkSimulationStep] = useState(0);

  const stationCenter = STATION_COORDINATES[stationCode] || { lat: 28.6431, lng: 77.2197 };
  const passengerLat = passengerLocation?.latitude || stationCenter.lat + 0.00035;
  const passengerLng = passengerLocation?.longitude || stationCenter.lng + 0.00020;

  const workerLat = workerLocation?.latitude || (stationCenter.lat + 0.00085 - walkSimulationStep * 0.0001);
  const workerLng = workerLocation?.longitude || (stationCenter.lng + 0.00065 - walkSimulationStep * 0.00009);

  const calculateDistanceMeters = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3;
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lon2 - lon1) * Math.PI) / 180;

    const a =
      Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
      Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return Math.max(15, Math.round(R * c));
  };

  const distanceMeters = calculateDistanceMeters(passengerLat, passengerLng, workerLat, workerLng);
  const etaMinutes = Math.max(1, Math.ceil(distanceMeters / 65));

  const handlePingGPS = async () => {
    setIsUpdatingLocation(true);
    try {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            sendLocationUpdate(pos.coords.latitude, pos.coords.longitude);
            setIsUpdatingLocation(false);
          },
          () => {
            simulateMovementStep();
            setIsUpdatingLocation(false);
          },
          { enableHighAccuracy: true, timeout: 6000 }
        );
      } else {
        simulateMovementStep();
        setIsUpdatingLocation(false);
      }
    } catch (e) {
      simulateMovementStep();
      setIsUpdatingLocation(false);
    }
  };

  const simulateMovementStep = () => {
    const nextStep = Math.min(4, walkSimulationStep + 1);
    setWalkSimulationStep(nextStep);

    if (userRole === 'worker') {
      const newLat = stationCenter.lat + 0.00085 - nextStep * 0.0001;
      const newLng = stationCenter.lng + 0.00065 - nextStep * 0.00009;
      sendLocationUpdate(newLat, newLng, `Walking on Platform toward Coach ${coachNumber}`);
    } else {
      sendLocationUpdate(passengerLat, passengerLng, undefined);
    }
  };

  const sendLocationUpdate = async (
    lat: number,
    lng: number,
    statusDesc?: string
  ) => {
    try {
      await fetch(`/api/worker-requests/${requestId}/location`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          role: userRole,
          latitude: lat,
          longitude: lng,
          platform: 'Platform 2',
          coach: coachNumber,
          seat: seatNumber,
          currentStatusText: statusDesc || (userRole === 'worker' ? 'Approaching Coach Door' : 'At Berth Seat'),
        }),
      });
      setLastSyncText(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      onLocationUpdate?.(userRole, {
        latitude: lat,
        longitude: lng,
        platform: 'Platform 2',
        coach: coachNumber,
        seat: seatNumber,
        currentStatusText: statusDesc,
      });
    } catch (e) {
      console.warn('Location sync notice:', e);
    }
  };

  const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${workerLat},${workerLng}&destination=${passengerLat},${passengerLng}&travelmode=walking`;
  const googleMapsEmbedUrl = `https://www.google.com/maps?q=${passengerLat},${passengerLng}&z=18&output=embed`;

  return (
    <div className="bg-white/95 rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
      {/* Header Bar */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-300 animate-ping" />
            <span className="text-[10px] font-black uppercase tracking-wider text-white bg-white/20 px-2 py-0.5 rounded border border-white/25">
              Live Mutual Tracking
            </span>
            <span className="text-xs text-blue-100 font-mono tabular-nums">
              Req #{requestId}
            </span>
          </div>

          <h3 className="text-base sm:text-lg font-black text-white">
            {userRole === 'passenger' ? `Tracking Worker: ${workerName}` : `Navigating to Passenger: ${passengerName}`}
          </h3>

          <p className="text-xs text-blue-100">
            {stationName} ({stationCode}) · Platform 2 · Train {trainNumber} · Coach {coachNumber} ({seatNumber})
          </p>
        </div>

        {/* Switcher */}
        <div className="flex items-center gap-2">
          <div className="flex bg-white/15 p-1 rounded-xl border border-white/20 text-xs font-bold">
            <button
              onClick={() => setMapType('platform-radar')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                mapType === 'platform-radar'
                  ? 'bg-white text-blue-700 font-black shadow-xs'
                  : 'text-white/90 hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Coach Radar</span>
            </button>

            <button
              onClick={() => setMapType('google-map')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                mapType === 'google-map'
                  ? 'bg-white text-blue-700 font-black shadow-xs'
                  : 'text-white/90 hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Google Map</span>
            </button>
          </div>

          <a
            href={googleMapsDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="p-2 bg-white hover:bg-blue-50 text-blue-700 rounded-xl border border-white transition cursor-pointer flex items-center gap-1 text-xs font-bold shadow-xs"
          >
            <Navigation className="w-3.5 h-3.5 text-blue-600" />
            <span className="hidden sm:inline">Directions</span>
            <ExternalLink className="w-3 h-3 text-blue-500" />
          </a>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="bg-slate-50 border-b border-slate-200 p-3 sm:px-5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5 font-bold text-slate-700">
            <Radio className="w-4 h-4 text-blue-600 animate-pulse" />
            <span>Distance: <strong className="text-sm font-black text-slate-900 tabular-nums">{distanceMeters} m</strong></span>
          </div>

          <div className="flex items-center gap-1.5 text-slate-700">
            <Clock className="w-3.5 h-3.5 text-orange-600" />
            <span>Walking ETA: <strong className="text-blue-700 font-bold tabular-nums">~{etaMinutes} min</strong></span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-slate-500 text-[11px] tabular-nums">
            <span>Synced: {lastSyncText}</span>
          </div>
        </div>

        <button
          onClick={handlePingGPS}
          disabled={isUpdatingLocation}
          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
        >
          <LocateFixed className={`w-3.5 h-3.5 text-white ${isUpdatingLocation ? 'animate-spin' : ''}`} />
          <span>{userRole === 'worker' ? 'Update My Position' : 'Update Berth GPS'}</span>
        </button>
      </div>

      {/* Map Content Area */}
      <div className="relative">
        {mapType === 'platform-radar' ? (
          <div className="p-4 sm:p-6 bg-sky-50/70 space-y-4">
            <div className="relative bg-white border border-slate-200 rounded-2xl p-5 shadow-xs overflow-hidden min-h-[300px] flex flex-col justify-between">
              {/* Background Railway Track Lines */}
              <div className="absolute inset-0 opacity-25 pointer-events-none flex flex-col justify-around py-4">
                <div className="border-b-2 border-dashed border-sky-300 w-full" />
                <div className="border-b-4 border-slate-300 w-full" />
                <div className="border-b-2 border-dashed border-sky-300 w-full" />
              </div>

              {/* Top Radar Legend */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-orange-600 ring-2 ring-orange-200" />
                    <span className="font-bold text-slate-900">Passenger: Coach {coachNumber} ({seatNumber})</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-emerald-200 animate-pulse" />
                    <span className="font-bold text-emerald-700">Worker: {workerName} ({workerSkill})</span>
                  </div>
                </div>

                <div className="text-[11px] font-mono text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                  Platform 2
                </div>
              </div>

              {/* Train Carriage */}
              <div className="relative z-10 my-4 space-y-2">
                <div className="text-[11px] font-bold text-slate-600 flex items-center justify-between">
                  <span className="flex items-center gap-1 text-slate-900">
                    <Train className="w-3.5 h-3.5 text-blue-600" />
                    <span>Train {trainNumber} ({stationCode})</span>
                  </span>
                  <span>Engine ◄──</span>
                </div>

                <div className="flex items-center gap-1.5 overflow-x-auto py-3 px-1">
                  {['ENG', 'H1', 'A1', 'A2', 'B1', 'B2', 'B3', 'B4', 'S1', 'S2'].map((c) => {
                    const isTargetCoach = c === coachNumber || (coachNumber && coachNumber.includes(c));
                    return (
                      <div
                        key={c}
                        className={`relative px-3 py-2.5 rounded-xl text-center font-mono text-xs shrink-0 font-black transition-all ${
                          isTargetCoach
                            ? 'bg-orange-600 text-white shadow-md ring-4 ring-orange-200 scale-105'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}
                      >
                        {c}
                        {isTargetCoach && (
                          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-blue-700 text-white text-[9px] px-1.5 py-0.5 rounded-full font-sans font-bold whitespace-nowrap shadow-xs">
                            🎯 Passenger
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Platform Walk Path */}
              <div className="relative z-10 bg-slate-50 rounded-xl p-3 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                  <span className="font-bold text-slate-900">Platform Walkway:</span>
                  <span className="text-blue-700 font-bold text-[11px]">Status: {workerStatusText}</span>
                </div>

                <div className="relative w-full h-3 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-600 via-teal-500 to-orange-500 transition-all duration-700 rounded-full"
                    style={{ width: `${Math.min(100, Math.max(15, 100 - (distanceMeters / 150) * 100))}%` }}
                  />
                </div>

                <div className="flex justify-between text-[11px] text-slate-600 gap-2">
                  <span>Platform Entry</span>
                  <span className="font-bold text-emerald-700 tabular-nums">{distanceMeters}m to Coach Door</span>
                  <span>Coach {coachNumber}</span>
                </div>
              </div>

              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-slate-200 text-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="text-slate-700">
                    {userRole === 'passenger'
                      ? `Worker ${workerName} verified and heading to your coach.`
                      : `Passenger ${passengerName} at Berth ${seatNumber}, Coach ${coachNumber}.`}
                  </span>
                </div>

                <div className="text-[11px] text-slate-500 font-mono tabular-nums">
                  GPS: {passengerLat.toFixed(4)}, {passengerLng.toFixed(4)}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative w-full h-[360px] bg-slate-100">
            <iframe
              title="Google Maps Mutual Tracking"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              src={googleMapsEmbedUrl}
              className="w-full h-full"
            />

            <div className="absolute top-3 left-3 bg-white/95 text-slate-900 p-2.5 rounded-xl border border-blue-200 text-xs shadow-md space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-blue-700">
                <MapPin className="w-3.5 h-3.5" />
                <span>{stationName} ({stationCode})</span>
              </div>
              <div className="text-[11px] text-slate-600 tabular-nums">
                Distance: <strong className="text-slate-900">{distanceMeters} m</strong> · ETA: <strong className="text-slate-900">~{etaMinutes} min</strong>
              </div>
            </div>

            <div className="absolute bottom-3 right-3">
              <a
                href={googleMapsDirectionsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-black shadow-md flex items-center gap-1.5"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>Open Google Maps</span>
                <ExternalLink className="w-3 h-3 text-white/80" />
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
