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
  Radio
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

// Station reference coordinates for Indian Railway hubs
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

  // Fallback coordinates based on station code
  const stationCenter = STATION_COORDINATES[stationCode] || { lat: 28.6431, lng: 77.2197 };

  // Current coords with minor realistic offset along platform
  const passengerLat = passengerLocation?.latitude || stationCenter.lat + 0.00035;
  const passengerLng = passengerLocation?.longitude || stationCenter.lng + 0.00020;

  // Worker coordinates simulate movement or use stored
  const workerLat = workerLocation?.latitude || (stationCenter.lat + 0.00085 - walkSimulationStep * 0.0001);
  const workerLng = workerLocation?.longitude || (stationCenter.lng + 0.00065 - walkSimulationStep * 0.00009);

  // Compute straight-line distance in meters (Haversine formula approximation)
  const calculateDistanceMeters = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371e3; // metres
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
  const etaMinutes = Math.max(1, Math.ceil(distanceMeters / 65)); // 65 meters per minute walking speed

  // Handle GPS coordinate update
  const handlePingGPS = async () => {
    setIsUpdatingLocation(true);
    try {
      if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            const newLat = pos.coords.latitude;
            const newLng = pos.coords.longitude;
            sendLocationUpdate(newLat, newLng);
            setIsUpdatingLocation(false);
          },
          (err) => {
            console.warn('Geolocation warning (using station platform coordinates):', err.message);
            // Simulated walk step along platform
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

  // Google Maps Directions link for native app navigation
  const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&origin=${workerLat},${workerLng}&destination=${passengerLat},${passengerLng}&travelmode=walking`;

  // Google Maps Embed URL centered on coordinates
  const googleMapsEmbedUrl = `https://www.google.com/maps?q=${passengerLat},${passengerLng}&z=18&output=embed`;

  return (
    <div className="bg-[#111114] rounded-3xl border border-zinc-800 shadow-2xl overflow-hidden">
      
      {/* Header Bar */}
      <div className="bg-[#18181D] text-white p-4 sm:p-5 border-b border-zinc-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-blue-500 animate-ping" />
            <span className="text-[10px] font-black uppercase tracking-wider text-blue-300 bg-blue-950/60 px-2 py-0.5 rounded border border-blue-700/50">
              Live Mutual Tracking Active
            </span>
            <span className="text-xs text-zinc-400 font-mono tabular-nums">
              Req #{requestId}
            </span>
          </div>

          <h3 className="text-base sm:text-lg font-black text-white flex items-center gap-2">
            <span>{userRole === 'passenger' ? `Tracking Worker: ${workerName}` : `Navigating to Passenger: ${passengerName}`}</span>
          </h3>

          <p className="text-xs text-zinc-400">
            {stationName} ({stationCode}) · Platform 2 · Train {trainNumber} · Coach {coachNumber} ({seatNumber})
          </p>
        </div>

        {/* View Switcher & Action */}
        <div className="flex items-center gap-2">
          <div className="flex bg-[#111114] p-1 rounded-xl border border-zinc-800 text-xs font-bold">
            <button
              onClick={() => setMapType('platform-radar')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                mapType === 'platform-radar'
                  ? 'bg-blue-600 text-white font-black'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Coach Radar</span>
            </button>

            <button
              onClick={() => setMapType('google-map')}
              className={`px-3 py-1 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                mapType === 'google-map'
                  ? 'bg-blue-600 text-white font-black'
                  : 'text-zinc-400 hover:text-white'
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
            title="Open turn-by-turn route in Google Maps app"
            className="p-2 bg-[#111114] hover:bg-zinc-800 hover:border-blue-500/60 text-white rounded-xl border border-zinc-700 transition cursor-pointer flex items-center gap-1 text-xs font-bold"
          >
            <Navigation className="w-3.5 h-3.5 text-blue-400" />
            <span className="hidden sm:inline">Directions</span>
            <ExternalLink className="w-3 h-3 text-zinc-400" />
          </a>
        </div>
      </div>

      {/* Metrics Banner */}
      <div className="bg-[#141418] border-b border-zinc-800 p-3 sm:px-5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-1.5 font-bold text-zinc-200">
            <Radio className="w-4 h-4 text-blue-400 animate-pulse" />
            <span>Mutual Distance: <strong className="text-sm font-black text-white tabular-nums">{distanceMeters} meters</strong></span>
          </div>

          <div className="flex items-center gap-1.5 text-zinc-300">
            <Clock className="w-3.5 h-3.5 text-blue-400" />
            <span>Walking ETA: <strong className="text-blue-400 font-bold tabular-nums">~{etaMinutes} min{etaMinutes > 1 ? 's' : ''}</strong></span>
          </div>

          <div className="hidden md:flex items-center gap-1.5 text-zinc-500 text-[11px] tabular-nums">
            <span>Synced: {lastSyncText}</span>
          </div>
        </div>

        {/* Update / Ping Button */}
        <button
          onClick={handlePingGPS}
          disabled={isUpdatingLocation}
          className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs disabled:opacity-50"
        >
          <LocateFixed className={`w-3.5 h-3.5 text-white ${isUpdatingLocation ? 'animate-spin' : ''}`} />
          <span>{userRole === 'worker' ? 'Update My Walking Position' : 'Update My Berth Location'}</span>
        </button>
      </div>

      {/* Map Content Area */}
      <div className="relative">
        {mapType === 'platform-radar' ? (
          <div className="p-4 sm:p-6 bg-[#0B0B0E] space-y-4">
            
            {/* Visual Railway Coach & Platform Radar View */}
            <div className="relative bg-[#111114] border border-zinc-800 rounded-2xl p-5 shadow-inner overflow-hidden min-h-[300px] flex flex-col justify-between">
              
              {/* Background Railway Track Lines */}
              <div className="absolute inset-0 opacity-20 pointer-events-none flex flex-col justify-around py-4">
                <div className="border-b-2 border-dashed border-zinc-600 w-full" />
                <div className="border-b-4 border-zinc-700 w-full" />
                <div className="border-b-2 border-dashed border-zinc-600 w-full" />
              </div>

              {/* Top Radar Legend */}
              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-zinc-800 text-xs">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-red-500 ring-2 ring-red-500/30" />
                    <span className="font-bold text-white">Passenger: Coach {coachNumber} ({seatNumber})</span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <span className="w-3 h-3 rounded-full bg-emerald-400 ring-2 ring-emerald-400/30 animate-pulse" />
                    <span className="font-bold text-emerald-400">Worker: {workerName} ({workerSkill})</span>
                  </div>
                </div>

                <div className="text-[11px] font-mono text-zinc-300 bg-[#18181D] px-2 py-0.5 rounded border border-zinc-700">
                  Platform 2 · Long-Distance Track
                </div>
              </div>

              {/* Train Carriage Representation */}
              <div className="relative z-10 my-4 space-y-2">
                <div className="text-[11px] font-bold text-zinc-400 flex items-center justify-between">
                  <span className="flex items-center gap-1 text-white">
                    <Train className="w-3.5 h-3.5 text-red-500" />
                    <span>Train {trainNumber} ({stationCode} Halt)</span>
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
                            ? 'bg-red-600 text-white shadow-md ring-4 ring-red-600/30 scale-105'
                            : 'bg-[#18181D] text-zinc-400 border border-zinc-800'
                        }`}
                      >
                        {c}
                        {isTargetCoach && (
                          <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-[#070709] text-red-300 border border-red-700/60 text-[9px] px-1.5 py-0.5 rounded-full font-sans font-bold whitespace-nowrap shadow-xs">
                            🎯 Passenger
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Platform Concourse Walk Path */}
              <div className="relative z-10 bg-[#18181D] rounded-xl p-3 border border-zinc-800 space-y-2">
                <div className="flex items-center justify-between text-xs gap-2 flex-wrap">
                  <span className="font-bold text-white">Platform 2 Walkway Concourse:</span>
                  <span className="text-blue-400 font-bold text-[11px]">
                    Status: {workerStatusText}
                  </span>
                </div>

                {/* Progress Line */}
                <div className="relative w-full h-3 bg-zinc-800 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-blue-600 via-blue-500 to-red-500 transition-all duration-700 rounded-full"
                    style={{ width: `${Math.min(100, Math.max(15, 100 - (distanceMeters / 150) * 100))}%` }}
                  />
                </div>

                <div className="flex justify-between text-[11px] text-zinc-400 gap-2">
                  <span>Worker Platform Entry (FOB Stairs)</span>
                  <span className="font-bold text-emerald-400 tabular-nums">{distanceMeters}m to Passenger Door</span>
                  <span>Coach {coachNumber} Doorway</span>
                </div>
              </div>

              {/* Bottom Live Summary */}
              <div className="relative z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 border-t border-zinc-800 text-xs">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span className="text-zinc-300">
                    {userRole === 'passenger'
                      ? `Worker ${workerName} is wearing an official Indian Railways service badge.`
                      : `Passenger ${passengerName} is seated at Berth ${seatNumber} in Coach ${coachNumber}.`}
                  </span>
                </div>

                <div className="flex items-center gap-2 text-[11px] text-zinc-500 font-mono tabular-nums">
                  <span>GPS: {passengerLat.toFixed(4)}, {passengerLng.toFixed(4)}</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Real Google Maps Embedded iFrame */
          <div className="relative w-full h-[360px] bg-[#0B0B0E]">
            <iframe
              title="Google Maps Mutual Tracking"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              allowFullScreen
              referrerPolicy="no-referrer-when-downgrade"
              src={googleMapsEmbedUrl}
              className="w-full h-full contrast-110"
            />
            
            {/* Overlay badge with distance */}
            <div className="absolute top-3 left-3 bg-[#09090B]/90 backdrop-blur-xs text-white p-2.5 rounded-xl border border-blue-700/50 text-xs shadow-md space-y-1">
              <div className="flex items-center gap-1.5 font-bold text-blue-400">
                <MapPin className="w-3.5 h-3.5" />
                <span>Station: {stationName} ({stationCode})</span>
              </div>
              <div className="text-[11px] text-zinc-300 tabular-nums">
                Mutual Distance: <strong className="text-white">{distanceMeters} meters</strong> · ETA: <strong className="text-white">~{etaMinutes} min</strong>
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
                <span>Open in Google Maps App</span>
                <ExternalLink className="w-3 h-3 text-white/80" />
              </a>
            </div>
          </div>
        )}
      </div>

    </div>
  );
};
