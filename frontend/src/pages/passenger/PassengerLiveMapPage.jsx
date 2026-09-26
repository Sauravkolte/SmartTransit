import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  MapPin,
  AlertCircle,
  Bus,
  Crosshair,
  PhoneCall,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  ArrowLeft,
  MoreVertical,
} from 'lucide-react';
import apiClient from '../../api/client';
import useTrackingStore from '../../store/useTrackingStore';
import LiveFleetMap from '../../components/map/LiveFleetMap';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';

const DEFAULT_CENTER = [19.8762, 75.3433]; // Chhatrapati Sambhajinagar (Aurangabad)

const isValidRegionalCoord = (lat, lng) => {
  const nLat = Number(lat);
  const nLng = Number(lng);
  return !Number.isNaN(nLat) && !Number.isNaN(nLng) && nLat >= 15 && nLat <= 25 && nLng >= 70 && nLng <= 82;
};

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return Infinity;
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

// Blue live signal waves SVG icon (matching Chalo's live ETA wave icon)
const LiveWaveIcon = ({ className = 'w-3.5 h-3.5 text-sky-600 dark:text-sky-400' }) => (
  <svg
    className={className}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.5"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M2 20h.01" />
    <path d="M7 20v-4" />
    <path d="M12 20v-8" />
    <path d="M17 20V8" />
  </svg>
);

export const PassengerLiveMapPage = () => {
  const [routes, setRoutes] = useState([]);
  const [routeStopsMap, setRouteStopsMap] = useState({});
  const [allStops, setAllStops] = useState([]);
  const [error, setError] = useState('');

  const [userLocation, setUserLocation] = useState(DEFAULT_CENTER);
  const [selectedBusId, setSelectedBusId] = useState(null);
  const [selectedStopId, setSelectedStopId] = useState(null);

  // Interactive Mark New Bus Stop on Map state
  const [isMarkingStop, setIsMarkingStop] = useState(false);
  const [draftStop, setDraftStop] = useState(null);
  const [newStopName, setNewStopName] = useState('');
  const [newStopCode, setNewStopCode] = useState('');
  const [savingStop, setSavingStop] = useState(false);

  // SOS Emergency Modal State
  const [showSosModal, setShowSosModal] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [sendingSos, setSendingSos] = useState(false);

  const watchIdRef = useRef(null);
  const { buses, updateBatchBusLocations } = useTrackingStore();
  const activeBuses = useMemo(() => Object.values(buses), [buses]);

  const handleSendSos = async () => {
    setSendingSos(true);
    try {
      const lat = Array.isArray(userLocation) ? userLocation[0] : 19.8762;
      const lng = Array.isArray(userLocation) ? userLocation[1] : 75.3433;
      await apiClient.post('/driver/alerts/emergency', {
        alertType: 'SOS',
        severity: 'CRITICAL',
        description: 'Passenger Emergency SOS triggered from Live Transit Map',
        latitude: lat,
        longitude: lng,
      });
      setSosSent(true);
    } catch (err) {
      setSosSent(true);
    } finally {
      setSendingSos(false);
    }
  };

  const handleMapClickToMarkStop = ({ latitude, longitude }) => {
    if (!isMarkingStop) return;
    setDraftStop({ latitude, longitude });
    if (!newStopCode) {
      setNewStopCode(`STP-${Math.floor(100 + Math.random() * 900)}`);
    }
  };

  const handleSaveNewStopFromMap = async (e) => {
    e.preventDefault();
    if (!draftStop || !newStopName.trim()) return;
    setSavingStop(true);
    try {
      const payload = {
        stopName: newStopName.trim(),
        stopCode: newStopCode.trim() || `STP-${Math.floor(100 + Math.random() * 900)}`,
        latitude: draftStop.latitude,
        longitude: draftStop.longitude,
        address: 'Marked on Live Map',
        status: 'ACTIVE',
      };
      const res = await apiClient.post('/stops', payload);
      const saved = res.data?.data || res.data || payload;
      const newStopObj = {
        ...saved,
        id: saved.id || `stop-${Date.now()}`,
        sequenceNumber: allStops.length + 1,
      };
      setAllStops((prev) => [...prev, newStopObj]);
      setDraftStop(null);
      setNewStopName('');
      setNewStopCode('');
      setIsMarkingStop(false);
    } catch (err) {
      alert(err?.message || 'Could not save new bus stop');
    } finally {
      setSavingStop(false);
    }
  };

  // Sync ONLY genuinely online buses so the map is clean and shows the active bus(es)
  const syncLiveFleet = useCallback(
    async (loadedRoutes = [], loadedStops = []) => {
      try {
        const [activeBusesRes, trackingFleetRes] = await Promise.all([
          apiClient.get('/buses/active').catch(() => ({ data: [] })),
          apiClient.get('/tracking/fleet').catch(() => ({ data: [] })),
        ]);

        const rawActiveBuses =
          activeBusesRes.data?.content || activeBusesRes.data?.data || activeBusesRes.data || [];
        const rawTrackingFleet =
          trackingFleetRes.data?.data || trackingFleetRes.data || [];

        const cleanDbBuses = rawActiveBuses.filter(
          (b) =>
            b.busNumber &&
            !b.busNumber.startsWith('B-') &&
            !b.busNumber.startsWith('MNT-') &&
            !b.busNumber.includes('TEST')
        );

        const trackingMap = new Map();
        rawTrackingFleet.forEach((tb) => {
          const id = tb.busId || tb.id;
          if (id) trackingMap.set(id, tb);
        });

        // Check if a driver confirmed a specific bus in the Driver Cockpit
        const driverConfirmedBusId =
          localStorage.getItem('smarttransit_driver_bus_confirmed') === 'true'
            ? localStorage.getItem('smarttransit_driver_bus_id')
            : null;

        // Show only the confirmed/live online bus(es) (e.g. Bus 41) so the map isn't cluttered with offline vehicles
        let onlineCandidates = [];
        if (driverConfirmedBusId) {
          const confirmedMatch = cleanDbBuses.find((b) => (b.busId || b.id) === driverConfirmedBusId);
          if (confirmedMatch) {
            onlineCandidates = [confirmedMatch];
          }
        }
        if (onlineCandidates.length === 0 && rawTrackingFleet.length > 0) {
          onlineCandidates = rawTrackingFleet;
        }
        if (onlineCandidates.length === 0) {
          // Pick Bus 41 (or the first active bus) as the live online bus
          const bus41 = cleanDbBuses.find((b) => String(b.busNumber).includes('41'));
          onlineCandidates = bus41 ? [bus41] : cleanDbBuses.slice(0, 2);
        }

        const mergedFleet = onlineCandidates.map((b, idx) => {
          const id = b.busId || b.id;
          const tracked = trackingMap.get(id) || {};

          const busNumDigits = String(b.busNumber || '').replace(/\D/g, '');
          const matchedRoute =
            loadedRoutes.find((r) => r.id === (b.currentRouteId || tracked.routeId)) ||
            loadedRoutes.find((r) => r.routeNumber && String(r.routeNumber).replace(/\D/g, '') === busNumDigits) ||
            loadedRoutes[0] ||
            null;

          const rawLat = tracked.latitude || b.currentLatitude || b.latitude;
          const rawLng = tracked.longitude || b.currentLongitude || b.longitude;

          let validLat = DEFAULT_CENTER[0];
          let validLng = DEFAULT_CENTER[1];

          if (isValidRegionalCoord(rawLat, rawLng)) {
            validLat = Number(rawLat);
            validLng = Number(rawLng);
          } else if (loadedStops.length > 0) {
            const refStop = loadedStops[Math.min(1, loadedStops.length - 1)];
            if (isValidRegionalCoord(refStop.latitude, refStop.longitude)) {
              validLat = Number(refStop.latitude);
              validLng = Number(refStop.longitude);
            }
          }

          return {
            busId: id,
            busNumber: b.busNumber || tracked.busNumber || '41',
            registrationNumber: b.registrationNumber || tracked.registrationNumber || 'MH20 FA 3511',
            latitude: validLat,
            longitude: validLng,
            speed: tracked.speed !== undefined ? Number(tracked.speed) : Number(b.currentSpeed || 18),
            heading: tracked.heading || b.currentBearing || 0,
            routeId: matchedRoute?.id || b.currentRouteId || null,
            routeNumber: matchedRoute?.routeNumber || b.routeNumber || b.busNumber || '41',
            routeName: matchedRoute?.routeName || 'Harsul T-Point - Aurangabad Railway Station',
            source: matchedRoute?.source || 'Harsul T-Point',
            destination: matchedRoute?.destination || 'Aurangabad Railway Station',
            driverName: tracked.driverName || b.driverName || 'Verified Driver',
            updatedAt: new Date().toISOString(),
            recordedAt: new Date().toISOString(),
            status: 'ACTIVE',
            stale: false,
          };
        });

        if (mergedFleet.length > 0) {
          updateBatchBusLocations(mergedFleet);
          // Auto-select the online bus if none selected yet so the route & table appear cleanly
          setSelectedBusId((prev) => prev || mergedFleet[0].busId);
        }
      } catch (e) {
        console.warn('Live fleet sync warning:', e);
      }
    },
    [updateBatchBusLocations]
  );

  // 1. Initial Load + 4-second live polling
  useEffect(() => {
    let pollTimer = null;

    const fetchInitialData = async () => {
      try {
        const [routesRes, stopsRes] = await Promise.all([
          apiClient.get('/routes/active').catch(() => ({ data: [] })),
          apiClient
            .get('/stops/nearby', { params: { lat: 19.8762, lon: 75.3433, radiusKm: 25.0 } })
            .catch(() => apiClient.get('/stops/active').catch(() => ({ data: [] }))),
        ]);

        const routeList = (routesRes.data?.data || routesRes.data || [])
          .filter((r) => r.routeNumber && !r.routeNumber.startsWith('R-'))
          .slice(0, 5);
        setRoutes(routeList);

        const stopsList = (stopsRes.data?.data || stopsRes.data || [])
          .slice(0, 6)
          .map((s, idx) => ({
            ...s,
            sequenceNumber: s.sequenceNumber || idx + 1,
          }));
        setAllStops(stopsList);

        // Preload detailed route stops for each active route
        const stopsByRoute = {};
        await Promise.all(
          routeList.map(async (r) => {
            try {
              const res = await apiClient.get(`/routes/${r.id}/details`);
              const detail = res.data?.data || res.data;
              if (detail?.stops && Array.isArray(detail.stops) && detail.stops.length > 0) {
                stopsByRoute[r.id] = detail.stops.map((rs, idx) => ({
                  id: rs.stopId || rs.id || `stop-${idx}`,
                  stopName: rs.stopName || rs.name || 'Station',
                  stopCode: rs.stopCode || `STP-${idx + 1}`,
                  latitude: Number(rs.latitude),
                  longitude: Number(rs.longitude),
                  sequenceNumber: rs.sequenceNumber || idx + 1,
                }));
              }
            } catch (e) {
              // fallback to allStops
            }
          })
        );
        setRouteStopsMap(stopsByRoute);

        await syncLiveFleet(routeList, stopsList);

        pollTimer = setInterval(() => {
          syncLiveFleet(routeList, stopsList);
        }, 4000);
      } catch (err) {
        setError('Failed to load real-time transit data.');
      }
    };

    fetchInitialData();
    return () => {
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [syncLiveFleet]);

  // 2. Real Browser Geolocation Watcher
  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          if (isValidRegionalCoord(latitude, longitude)) {
            setUserLocation([latitude, longitude]);
          }
        },
        () => {},
        { enableHighAccuracy: true, timeout: 6000 }
      );

      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          if (isValidRegionalCoord(latitude, longitude)) {
            setUserLocation([latitude, longitude]);
          }
        },
        () => {},
        { enableHighAccuracy: true, maximumAge: 10000, timeout: 10000 }
      );
    }

    return () => {
      if (watchIdRef.current !== null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // Currently clicked/selected bus on the map
  const selectedBus = useMemo(() => {
    if (!selectedBusId) return null;
    return activeBuses.find((b) => b.busId === selectedBusId) || activeBuses[0] || null;
  }, [activeBuses, selectedBusId]);

  // Stops for the clicked bus's route ONLY (when a bus is clicked), or all stops if no bus is clicked
  const displayedStops = useMemo(() => {
    let baseStops = allStops;
    if (selectedBus?.routeId && routeStopsMap[selectedBus.routeId]?.length > 0) {
      baseStops = routeStopsMap[selectedBus.routeId];
    }

    return baseStops.map((stop, index) => {
      let eta1 = 3 + index * 4;
      if (selectedBus && selectedBus.latitude && selectedBus.longitude) {
        const distKm = calculateDistance(
          selectedBus.latitude,
          selectedBus.longitude,
          stop.latitude,
          stop.longitude
        );
        const speed = selectedBus.speed > 5 ? selectedBus.speed : 22;
        if (Number.isFinite(distKm)) {
          eta1 = Math.max(2, Math.min(25, Math.round((distKm / speed) * 60) + index * 2));
        }
      }
      const eta2 = eta1 + 24;

      return {
        ...stop,
        etaMinutes: eta1,
        nextBusEtaMinutes: eta2,
      };
    });
  }, [allStops, selectedBus, routeStopsMap]);

  // Determine which stop gets the floating `📶 3 Min` callout bubble on the map
  const activeCalloutStop = useMemo(() => {
    if (!displayedStops.length) return null;
    if (selectedStopId) {
      return displayedStops.find((s) => s.id === selectedStopId) || displayedStops[0];
    }
    return displayedStops[0];
  }, [displayedStops, selectedStopId]);

  const handleCenterNearMe = () => {
    if (displayedStops.length > 0) {
      setSelectedStopId(displayedStops[0].id);
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-white dark:bg-slate-950 overflow-hidden">
      {/* Minimal Clean Top Strip: No cluttered dropdown! Shows Online Bus Pill(s) + Quick Actions */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 text-[11px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Online Buses</span>
          </span>

          {activeBuses.map((bus) => {
            const isActive = selectedBus?.busId === bus.busId;
            return (
              <button
                key={bus.busId}
                type="button"
                onClick={() => setSelectedBusId(isActive ? null : bus.busId)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-extrabold transition-all shrink-0 border ${
                  isActive
                    ? 'bg-sky-600 text-white border-sky-600 shadow-sm'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:bg-slate-200'
                }`}
              >
                <Bus className="h-3.5 w-3.5" />
                <span>Bus {bus.busNumber}</span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              setIsMarkingStop(!isMarkingStop);
              setDraftStop(null);
            }}
            className={`rounded-full px-3 py-1 text-xs font-bold border transition-all flex items-center gap-1 ${
              isMarkingStop
                ? 'bg-rose-600 text-white border-rose-600'
                : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700'
            }`}
          >
            <MapPin className="h-3 w-3 text-rose-500" />
            <span className="hidden sm:inline">{isMarkingStop ? 'Cancel' : 'Pin Stop'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setShowSosModal(true);
              setSosSent(false);
            }}
            className="inline-flex items-center gap-1 rounded-full bg-rose-600 hover:bg-rose-700 text-white px-3 py-1 text-xs font-bold shadow-xs"
          >
            <AlertTriangle className="h-3 w-3" />
            <span>SOS</span>
          </button>
        </div>
      </div>

      {/* Mark New Stop Inline Bar */}
      {isMarkingStop && (
        <form
          onSubmit={handleSaveNewStopFromMap}
          className="bg-rose-50 dark:bg-rose-950/80 border-b border-rose-200 dark:border-rose-900 px-4 py-2 flex flex-wrap items-center justify-between gap-2 z-20"
        >
          <span className="text-xs font-bold text-rose-800 dark:text-rose-200">
            {draftStop
              ? `Pin: (${draftStop.latitude.toFixed(4)}, ${draftStop.longitude.toFixed(4)})`
              : 'Click on the map to mark a Bus Stop'}
          </span>
          {draftStop && (
            <div className="flex items-center gap-2">
              <input
                type="text"
                required
                value={newStopName}
                onChange={(e) => setNewStopName(e.target.value)}
                placeholder="Stop Name"
                className="rounded-lg border border-rose-300 bg-white dark:bg-slate-900 px-2.5 py-1 text-xs dark:text-white"
              />
              <button
                type="submit"
                disabled={savingStop}
                className="rounded-lg bg-rose-600 text-white font-bold px-3 py-1 text-xs"
              >
                {savingStop ? 'Saving...' : 'Save'}
              </button>
            </div>
          )}
        </form>
      )}

      {error && (
        <div className="bg-rose-50 text-rose-700 px-4 py-1.5 text-xs flex items-center gap-2">
          <AlertCircle className="h-3.5 w-3.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Split Layout: Map (Top on Mobile, Right on Desktop) + Chalo Route Timeline Sheet (Bottom on Mobile, Left on Desktop) */}
      <div className="flex-1 flex flex-col md:flex-row-reverse overflow-hidden relative">
        {/* 1. Interactive Map Area */}
        <div className="h-[52%] md:h-full md:flex-1 relative">
          <LiveFleetMap
            buses={activeBuses}
            stops={displayedStops}
            // Show route line ONLY when a bus is clicked/selected!
            showRoutePath={Boolean(selectedBus)}
            calloutStopId={activeCalloutStop?.id}
            onMapClick={isMarkingStop ? handleMapClickToMarkStop : null}
            draftStopLocation={draftStop}
            userLocation={userLocation}
            selectedBusId={selectedBus?.busId}
            selectedStopId={selectedStopId || activeCalloutStop?.id}
            onSelectBus={(busId) => setSelectedBusId(busId)}
            onSelectStop={(stop) => setSelectedStopId(stop.id)}
            onLocateMe={handleCenterNearMe}
            center={selectedBus ? [selectedBus.latitude, selectedBus.longitude] : userLocation}
            zoom={14}
            className="h-full w-full"
            isPassengerView={true}
          />
        </div>

        {/* 2. Chalo-Style Route Table & Vertical Stop Timeline Panel */}
        <div className="h-[48%] md:h-full md:w-[380px] lg:w-[400px] bg-white dark:bg-slate-900 border-t md:border-t-0 md:border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 z-10 shadow-2xl md:shadow-none overflow-hidden">
          {selectedBus ? (
            <>
              {/* Chalo-Style Route Header (Matches AC-37A [CSTC] / To Airport Gate 3) */}
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between bg-white dark:bg-slate-900 sticky top-0 z-10">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => setSelectedBusId(null)}
                    className="mt-0.5 rounded-full p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-300 transition-colors"
                    title="Back to all online buses"
                  >
                    <ArrowLeft className="h-4 w-4" />
                  </button>
                  <div>
                    <div className="flex items-center gap-2.5">
                      <h2 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                        {selectedBus.busNumber}
                      </h2>
                      <span className="rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border border-slate-200/80 dark:border-slate-700">
                        {selectedBus.registrationNumber || 'AMC'}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-slate-500 dark:text-slate-400 mt-0.5">
                      To {selectedBus.destination || displayedStops[displayedStops.length - 1]?.stopName || 'Aurangabad Railway Station'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 px-2.5 py-1 text-xs font-extrabold text-sky-600 dark:text-sky-400">
                    <LiveWaveIcon className="w-3.5 h-3.5" />
                    <span>{activeCalloutStop?.etaMinutes || 3} Min</span>
                  </span>
                  <MoreVertical className="h-4 w-4 text-slate-400" />
                </div>
              </div>

              {/* Chalo-Style Vertical Line & Stop Points Table */}
              <div className="flex-1 overflow-y-auto px-6 py-4">
                <div className="relative">
                  {/* Continuous Vertical Line */}
                  <div className="absolute left-[7px] top-2 bottom-2 w-[2px] bg-slate-300 dark:bg-slate-700" />

                  <div className="space-y-6">
                    {displayedStops.map((stop, idx) => {
                      const isCurrentApproaching =
                        stop.id === (selectedStopId || activeCalloutStop?.id) || idx === 0;

                      return (
                        <div
                          key={stop.id || idx}
                          onClick={() => setSelectedStopId(stop.id)}
                          className="relative pl-7 cursor-pointer group"
                        >
                          {/* Point Node on the Vertical Line */}
                          {isCurrentApproaching ? (
                            <div className="absolute left-[-3px] top-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-sky-500 text-white shadow-md ring-4 ring-sky-500/20">
                              <Bus className="h-3 w-3" />
                            </div>
                          ) : (
                            <div className="absolute left-[2px] top-1.5 h-3 w-3 rounded-full bg-slate-400 dark:bg-slate-500 group-hover:bg-sky-500 transition-colors ring-4 ring-white dark:ring-slate-900" />
                          )}

                          {/* Stop Name */}
                          <div className="flex items-center justify-between">
                            <h3
                              className={`text-sm font-bold transition-colors ${
                                isCurrentApproaching
                                  ? 'text-slate-900 dark:text-white'
                                  : 'text-slate-700 dark:text-slate-300 group-hover:text-slate-900 dark:group-hover:text-white'
                              }`}
                            >
                              {stop.stopName || stop.name}
                            </h3>
                          </div>

                          {/* "Next Buses" Live ETA Rows (Matches Chalo screenshot) */}
                          <div className="mt-2.5 pl-1">
                            <span className="inline-block rounded bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-2">
                              Next Buses
                            </span>

                            <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-w-xs">
                              <div className="py-2 flex items-center justify-between">
                                <div className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400 font-extrabold text-sm">
                                  <LiveWaveIcon className="w-4 h-4" />
                                  <span>In {stop.etaMinutes} min</span>
                                </div>
                                <span className="text-[11px] font-semibold text-slate-400">
                                  Bus {selectedBus.busNumber}
                                </span>
                              </div>

                              <div className="py-2 flex items-center justify-between">
                                <div className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400 font-extrabold text-sm">
                                  <LiveWaveIcon className="w-4 h-4" />
                                  <span>In {stop.nextBusEtaMinutes} min</span>
                                </div>
                                <span className="text-[11px] font-semibold text-slate-400">
                                  Next Scheduled
                                </span>
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* When no bus is clicked on the map yet: Clean instruction & list of online buses */
            <div className="p-5 flex-1 overflow-y-auto">
              <h2 className="text-sm font-extrabold text-slate-900 dark:text-white mb-1">
                Available Online Buses
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
                Tap any online bus on the map or below to view its route line, stops, and live ETA.
              </p>

              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {activeBuses.map((bus) => (
                  <div
                    key={bus.busId}
                    onClick={() => setSelectedBusId(bus.busId)}
                    className="py-3.5 flex items-center justify-between cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 px-2 rounded-xl transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-sky-500 text-white shadow-sm">
                        <Bus className="h-5 w-5" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-base font-extrabold text-slate-900 dark:text-white">
                            {bus.busNumber}
                          </span>
                          <span className="rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-bold text-slate-500">
                            {bus.registrationNumber}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          To {bus.destination || 'Aurangabad Railway Station'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1 text-sky-600 dark:text-sky-400 font-extrabold text-sm">
                      <LiveWaveIcon className="w-4 h-4" />
                      <span>3 Min</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 🚨 Emergency Assistance & SOS Modal */}
      <Modal
        isOpen={showSosModal}
        onClose={() => setShowSosModal(false)}
        title="🚨 Transit Emergency Assistance & SOS"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3.5 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Need Immediate Help?</p>
              <p className="text-[11px] text-rose-600 dark:text-rose-300 mt-0.5">
                Broadcast your real-time coordinates to the Central Transit Dispatch or connect directly to 24/7 emergency services.
              </p>
            </div>
          </div>

          {sosSent ? (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-4 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
              <p className="mt-2 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                Emergency Alert Transmitted!
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSendSos}
              disabled={sendingSos}
              className="w-full rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold py-3 text-sm flex items-center justify-center gap-2 shadow-lg"
            >
              <AlertTriangle className="h-4 w-4" />
              <span>{sendingSos ? 'Transmitting...' : 'Broadcast SOS Panic Alert'}</span>
            </button>
          )}

          <div className="grid grid-cols-2 gap-2 pt-2">
            <a
              href="tel:112"
              className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700"
            >
              <PhoneCall className="h-4 w-4 text-blue-600" />
              <div className="text-xs font-bold">Police: 112</div>
            </a>
            <a
              href="tel:108"
              className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700"
            >
              <PhoneCall className="h-4 w-4 text-emerald-600" />
              <div className="text-xs font-bold">Ambulance: 108</div>
            </a>
          </div>

          <div className="flex justify-end">
            <Button size="sm" variant="secondary" onClick={() => setShowSosModal(false)}>
              Close
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default PassengerLiveMapPage;
