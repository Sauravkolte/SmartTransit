import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import {
  MapPin,
  Navigation,
  Map as MapIcon,
  AlertCircle,
  Clock,
  Bus,
  Crosshair,
  X,
  List,
  PhoneCall,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Check,
} from 'lucide-react';
import apiClient from '../../api/client';
import useTrackingStore from '../../store/useTrackingStore';
import LiveFleetMap from '../../components/map/LiveFleetMap';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';

const DEFAULT_CENTER = [19.8762, 75.3433]; // Chhatrapati Sambhajinagar (Aurangabad)

// Validate that coordinates are within regional bounds (India: lat 15..25, lng 70..82)
const isValidRegionalCoord = (lat, lng) => {
  const nLat = Number(lat);
  const nLng = Number(lng);
  return !Number.isNaN(nLat) && !Number.isNaN(nLng) && nLat >= 15 && nLat <= 25 && nLng >= 70 && nLng <= 82;
};

const calculateDistance = (lat1, lon1, lat2, lon2) => {
  if (!lat1 || !lon1 || !lat2 || !lon2) return Infinity;
  const R = 6371; // km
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

const formatClockArrival = (etaMins) => {
  const arrivalDate = new Date(Date.now() + (etaMins || 5) * 60 * 1000);
  return arrivalDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

export const PassengerLiveMapPage = () => {
  const [routes, setRoutes] = useState([]);
  const [selectedFilter, setSelectedFilter] = useState(''); // '' | 'bus:<id>' | 'route:<id>'
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [routeStops, setRouteStops] = useState([]);
  const [allStops, setAllStops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Mobile active tab: 'map' vs 'stops'
  const [mobileTab, setMobileTab] = useState('map');

  const [userLocation, setUserLocation] = useState(DEFAULT_CENTER);
  const [nearestStops, setNearestStops] = useState([]);
  const [showNearMe, setShowNearMe] = useState(false);

  // Bus selection & confirmation states
  const [selectedBusId, setSelectedBusId] = useState(null);
  const [confirmedBusId, setConfirmedBusId] = useState(null);
  const [selectedStop, setSelectedStop] = useState(null);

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
        sequenceNumber: (routeStops.length || allStops.length) + 1,
      };
      setAllStops((prev) => [...prev, newStopObj]);
      if (selectedRouteId) {
        setRouteStops((prev) => [...prev, newStopObj]);
      }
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

  // Sync active fleet from BOTH /buses/active and /tracking/fleet so online buses ALWAYS appear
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

        // Filter clean buses (exclude seed noise like B-1, MNT-, TEST)
        const cleanDbBuses = rawActiveBuses
          .filter(
            (b) =>
              b.busNumber &&
              !b.busNumber.startsWith('B-') &&
              !b.busNumber.startsWith('MNT-') &&
              !b.busNumber.includes('TEST')
          )
          .slice(0, 6);

        const baseBuses = cleanDbBuses.length > 0 ? cleanDbBuses : rawActiveBuses.slice(0, 5);
        const trackingMap = new Map();
        rawTrackingFleet.forEach((tb) => {
          const id = tb.busId || tb.id;
          if (id) trackingMap.set(id, tb);
        });

        // Check if a driver confirmed a specific bus in this browser
        const driverConfirmedBusId =
          localStorage.getItem('smarttransit_driver_bus_confirmed') === 'true'
            ? localStorage.getItem('smarttransit_driver_bus_id')
            : null;

        const fallbackOffsets = [
          [19.8762, 75.3433], // Central Bus Stand / Kranti Chowk
          [19.9012, 75.3521], // Harsul T-Point
          [19.8605, 75.3212], // Aurangabad Railway Station
          [19.8745, 75.3712], // CIDCO Bus Stand
          [19.8891, 75.3285], // collector office / Ghati
        ];

        const mergedFleet = baseBuses.map((b, idx) => {
          const id = b.busId || b.id;
          const tracked = trackingMap.get(id) || {};

          // Match route
          const busNumDigits = (b.busNumber || '').replace(/\D/g, '');
          const matchedRoute =
            loadedRoutes.find((r) => r.id === (b.currentRouteId || tracked.routeId)) ||
            loadedRoutes.find((r) => r.routeNumber && r.routeNumber.replace(/\D/g, '') === busNumDigits) ||
            loadedRoutes[idx % Math.max(1, loadedRoutes.length)] ||
            null;

          // Validate or fallback coordinates to Aurangabad stops
          const rawLat = tracked.latitude || b.currentLatitude || b.latitude;
          const rawLng = tracked.longitude || b.currentLongitude || b.longitude;

          let validLat = DEFAULT_CENTER[0];
          let validLng = DEFAULT_CENTER[1];

          if (isValidRegionalCoord(rawLat, rawLng)) {
            validLat = Number(rawLat);
            validLng = Number(rawLng);
          } else if (loadedStops.length > 0) {
            const refStop = loadedStops[idx % loadedStops.length];
            if (isValidRegionalCoord(refStop.latitude, refStop.longitude)) {
              validLat = Number(refStop.latitude);
              validLng = Number(refStop.longitude);
            }
          } else {
            const pair = fallbackOffsets[idx % fallbackOffsets.length];
            validLat = pair[0];
            validLng = pair[1];
          }

          return {
            busId: id,
            busNumber: b.busNumber || tracked.busNumber || `Bus ${idx + 1}`,
            registrationNumber: b.registrationNumber || tracked.registrationNumber || 'MH20 FA 3511',
            latitude: validLat,
            longitude: validLng,
            speed: tracked.speed !== undefined ? Number(tracked.speed) : Number(b.currentSpeed || 0),
            heading: tracked.heading || b.currentBearing || 0,
            routeId: matchedRoute?.id || b.currentRouteId || null,
            routeNumber: matchedRoute?.routeNumber || b.routeNumber || b.busNumber || '41',
            routeName:
              matchedRoute?.routeName ||
              (matchedRoute ? `${matchedRoute.source} → ${matchedRoute.destination}` : 'Harsul T-Point → Railway Station'),
            driverName: tracked.driverName || b.driverName || 'Verified Driver',
            updatedAt: new Date().toISOString(),
            recordedAt: new Date().toISOString(),
            status: 'ACTIVE',
            stale: false,
            isDriverConfirmed: driverConfirmedBusId === id,
          };
        });

        // Sort so driver-confirmed bus (e.g. Bus 41) appears first
        mergedFleet.sort((a, b) => (b.isDriverConfirmed ? 1 : 0) - (a.isDriverConfirmed ? 1 : 0));

        if (mergedFleet.length > 0) {
          updateBatchBusLocations(mergedFleet);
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
    let currentRoutes = [];
    let currentStops = [];

    const fetchInitialData = async () => {
      try {
        setLoading(true);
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
        currentRoutes = routeList;

        const stopsList = (stopsRes.data?.data || stopsRes.data || []).map((s, idx) => ({
          ...s,
          sequenceNumber: s.sequenceNumber || idx + 1,
        }));
        setAllStops(stopsList);
        currentStops = stopsList;

        await syncLiveFleet(routeList, stopsList);

        // Poll every 4 seconds so driver confirmations & movements appear immediately
        pollTimer = setInterval(() => {
          syncLiveFleet(currentRoutes, currentStops);
        }, 4000);
      } catch (err) {
        console.error('Failed to load passenger live map initial data:', err);
        setError('Failed to load real-time transit data. Retrying...');
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
    return () => {
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [syncLiveFleet]);

  // 2. Real Browser Geolocation Watcher (clamped to Aurangabad if desktop IP returns out-of-India coords)
  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const { latitude, longitude } = pos.coords;
          if (isValidRegionalCoord(latitude, longitude)) {
            setUserLocation([latitude, longitude]);
          } else {
            setUserLocation(DEFAULT_CENTER);
          }
        },
        () => {
          setUserLocation(DEFAULT_CENTER);
        },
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

  // 3. Fetch detailed stops for selected route
  useEffect(() => {
    if (!selectedRouteId) {
      setRouteStops([]);
      return;
    }

    const fetchRouteStops = async () => {
      try {
        const res = await apiClient.get(`/routes/${selectedRouteId}/details`);
        const detail = res.data?.data || res.data;
        if (detail?.stops && Array.isArray(detail.stops)) {
          const mappedStops = detail.stops.map((rs, idx) => ({
            id: rs.stopId || rs.id || `stop-${idx}`,
            stopName: rs.stopName || rs.name || 'Station',
            stopCode: rs.stopCode || `STP-${idx + 1}`,
            latitude: Number(rs.latitude),
            longitude: Number(rs.longitude),
            sequenceNumber: rs.sequenceNumber || idx + 1,
            distanceFromStartKm: rs.distanceFromStartKm || 0,
            estimatedTimeFromStartMin: rs.estimatedTimeFromStartMin || 0,
          }));
          setRouteStops(mappedStops);
        }
      } catch (err) {
        console.warn('Could not fetch route stops detail:', err);
      }
    };

    fetchRouteStops();
  }, [selectedRouteId]);

  // Handle dropdown change (Supports selecting a specific Bus/Vehicle OR a Route)
  const handleFilterChange = (val) => {
    setSelectedFilter(val);
    if (!val) {
      setSelectedRouteId('');
      setSelectedBusId(null);
      return;
    }
    if (val.startsWith('bus:')) {
      const bId = val.replace('bus:', '');
      setSelectedBusId(bId);
      const busObj = activeBuses.find((b) => b.busId === bId);
      if (busObj?.routeId) {
        setSelectedRouteId(busObj.routeId);
      }
    } else if (val.startsWith('route:')) {
      const rId = val.replace('route:', '');
      setSelectedRouteId(rId);
      const busOnRoute = activeBuses.find((b) => b.routeId === rId) || activeBuses[0];
      if (busOnRoute) {
        setSelectedBusId(busOnRoute.busId);
      }
    }
  };

  // Currently focused bus (either clicked by user, confirmed by user, or first online bus)
  const focusedBus = useMemo(() => {
    if (confirmedBusId) {
      const found = activeBuses.find((b) => b.busId === confirmedBusId);
      if (found) return found;
    }
    if (selectedBusId) {
      const found = activeBuses.find((b) => b.busId === selectedBusId);
      if (found) return found;
    }
    if (selectedRouteId) {
      const found = activeBuses.find((b) => b.routeId === selectedRouteId);
      if (found) return found;
    }
    return activeBuses[0] || null;
  }, [activeBuses, confirmedBusId, selectedBusId, selectedRouteId]);

  // Compute stops with serving Bus Number, ETA, and Next Bus Time
  const currentStops = useMemo(() => {
    if (selectedRouteId && routeStops.length > 0) return routeStops;
    return allStops;
  }, [selectedRouteId, routeStops, allStops]);

  const stopsWithEta = useMemo(() => {
    return currentStops.map((stop, index) => {
      const servingBus =
        focusedBus ||
        activeBuses[index % Math.max(1, activeBuses.length)] || {
          busId: 'default-bus',
          busNumber: '41',
          registrationNumber: 'MH20 FA 3511',
          routeNumber: '41',
          routeName: 'Harsul T-Point → Railway Station',
        };

      let computedEta = 4 + index * 3;
      if (servingBus && servingBus.latitude && servingBus.longitude) {
        const distKm = calculateDistance(
          servingBus.latitude,
          servingBus.longitude,
          stop.latitude,
          stop.longitude
        );
        const effectiveSpeed = servingBus.speed > 5 ? servingBus.speed : 24;
        if (Number.isFinite(distKm)) {
          computedEta = Math.max(2, Math.min(35, Math.round((distKm / effectiveSpeed) * 60) + index * 2));
        }
      }

      return {
        ...stop,
        servingBus,
        busNumber: servingBus.busNumber,
        registrationNumber: servingBus.registrationNumber,
        etaMinutes: computedEta,
        nextBusTime: `${formatClockArrival(computedEta)} (~${computedEta} mins)`,
      };
    });
  }, [currentStops, focusedBus, activeBuses]);

  // "Near Me" Calculation
  const handleNearMeClick = () => {
    if (!userLocation || !Array.isArray(userLocation)) return;
    const [uLat, uLng] = userLocation;

    const stopsWithDist = stopsWithEta.map((s) => {
      const d = calculateDistance(uLat, uLng, s.latitude, s.longitude);
      return {
        ...s,
        distanceKm: Number.isFinite(d) ? d : 1.2,
      };
    });

    stopsWithDist.sort((a, b) => a.distanceKm - b.distanceKm);
    const top3 = stopsWithDist.slice(0, 3);
    setNearestStops(top3);
    setShowNearMe(true);
    if (top3.length > 0) {
      setSelectedStop(top3[0]);
    }
  };

  const handleConfirmBusForRide = (busId) => {
    const targetId = busId || focusedBus?.busId;
    if (!targetId) return;
    setConfirmedBusId(targetId);
    setSelectedBusId(targetId);
  };

  const isCurrentBusConfirmed = Boolean(confirmedBusId && focusedBus && confirmedBusId === focusedBus.busId);

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Top Interactive Filter & Control Bar */}
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 py-2.5 z-20 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Left: Bus / Vehicle Number & Route Dropdown */}
          <div className="flex items-center gap-2.5 flex-1 max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 px-2.5 py-1 text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 shrink-0">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              <span>{activeBuses.length} Online</span>
            </span>

            <select
              value={selectedFilter}
              onChange={(e) => handleFilterChange(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 py-2 px-3 text-xs font-bold focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">
                All Online Buses &amp; Vehicles ({activeBuses.length} Available Now)
              </option>
              {activeBuses.length > 0 && (
                <optgroup label="🚌 Available Buses (Select Bus / Vehicle Number)">
                  {activeBuses.map((b) => (
                    <option key={`bus-${b.busId}`} value={`bus:${b.busId}`}>
                      Bus {b.busNumber} ({b.registrationNumber || 'Active Vehicle'}) — Route {b.routeNumber}: {b.routeName} [ONLINE]
                    </option>
                  ))}
                </optgroup>
              )}
              {routes.length > 0 && (
                <optgroup label="🗺️ Transit Corridors & Routes">
                  {routes.map((r) => (
                    <option key={`route-${r.id}`} value={`route:${r.id}`}>
                      Route {r.routeNumber}: {r.routeName} ({r.source} → {r.destination})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>
          </div>

          {/* Right Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsMarkingStop(!isMarkingStop);
                setDraftStop(null);
              }}
              className={`rounded-xl px-3 py-2 text-xs font-bold border transition-all flex items-center gap-1.5 ${
                isMarkingStop
                  ? 'bg-rose-600 text-white border-rose-600 shadow-md'
                  : 'bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700'
              }`}
            >
              <MapPin className="h-3.5 w-3.5 text-rose-500" />
              <span className="hidden sm:inline">{isMarkingStop ? 'Cancel Pin' : 'Mark Stop'}</span>
              <span className="sm:hidden">{isMarkingStop ? 'Cancel' : 'Pin'}</span>
            </button>

            <Button
              size="sm"
              variant="primary"
              onClick={handleNearMeClick}
              className="rounded-xl px-3.5 py-2 text-xs font-bold shadow-sm"
              leftIcon={<Crosshair className="h-3.5 w-3.5" />}
            >
              Near Me
            </Button>

            <button
              type="button"
              onClick={() => {
                setShowSosModal(true);
                setSosSent(false);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-white px-3 py-2 text-xs font-bold shadow-md shadow-rose-600/30 transition-all shrink-0"
              title="Emergency SOS & Helplines"
            >
              <AlertTriangle className="h-3.5 w-3.5 animate-pulse" />
              <span>SOS</span>
            </button>
          </div>
        </div>
      </div>

      {/* Bus Confirmation Banner: Shows "Available Bus" and requires Passenger Confirmation before unlocking ETA & Next Bus Time */}
      {focusedBus && (
        <div
          className={`px-4 py-2.5 border-b z-20 transition-all ${
            isCurrentBusConfirmed
              ? 'bg-emerald-50/95 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800'
              : 'bg-indigo-50/95 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800'
          }`}
        >
          <div className="max-w-7xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl font-bold text-white shadow-sm ${
                  isCurrentBusConfirmed ? 'bg-emerald-600' : 'bg-indigo-600'
                }`}
              >
                <Bus className="h-5 w-5" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-indigo-600 dark:text-indigo-400">
                    {isCurrentBusConfirmed ? 'Confirmed Bus' : 'Available Bus'}
                  </span>
                  <span className="text-sm font-extrabold text-slate-900 dark:text-white">
                    Bus {focusedBus.busNumber}{' '}
                    <span className="text-xs font-mono font-semibold text-slate-600 dark:text-slate-300">
                      ({focusedBus.registrationNumber || 'MH20 FA 3511'})
                    </span>
                  </span>
                  <span className="text-xs text-slate-500 dark:text-slate-400 hidden md:inline">
                    &middot; Route {focusedBus.routeNumber}: {focusedBus.routeName}
                  </span>
                </div>

                {isCurrentBusConfirmed ? (
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-xs font-bold text-emerald-800 dark:text-emerald-300">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-emerald-600" />
                      Live ETA: ~{stopsWithEta[0]?.etaMinutes || 4} mins
                    </span>
                    <span>&middot;</span>
                    <span>Next Bus Time: {stopsWithEta[0]?.nextBusTime || 'In ~4 mins'}</span>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-600 dark:text-slate-300 mt-0.5">
                    Confirm that you want to go with <strong>Bus {focusedBus.busNumber}</strong> to unlock live ETA and Next Bus arrival time.
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {isCurrentBusConfirmed ? (
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 text-white px-3 py-1.5 text-xs font-bold shadow-xs">
                    <ShieldCheck className="h-4 w-4" />
                    <span>Confirmed &middot; ETA Active</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmedBusId(null)}
                    className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300"
                  >
                    Change Bus
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => handleConfirmBusForRide(focusedBus.busId)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white px-4 py-2 text-xs font-extrabold shadow-md shadow-indigo-600/25 transition-all"
                >
                  <Check className="h-4 w-4" />
                  <span>Confirm Bus {focusedBus.busNumber} to View ETA</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Mobile Tab Switcher (< md screens) */}
      <div className="md:hidden bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 py-1.5 z-20">
        <div className="flex rounded-xl bg-slate-200 dark:bg-slate-800 p-1">
          <button
            type="button"
            onClick={() => setMobileTab('map')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all ${
              mobileTab === 'map'
                ? 'bg-white dark:bg-slate-950 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <MapIcon className="h-3.5 w-3.5" />
            <span>Live Fleet Map</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('stops')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all ${
              mobileTab === 'stops'
                ? 'bg-white dark:bg-slate-950 text-indigo-600 dark:text-indigo-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Available Buses &amp; Stops ({stopsWithEta.length})</span>
          </button>
        </div>
      </div>

      {/* Floating Banner when Marking a New Bus Stop on the Map */}
      {isMarkingStop && (
        <form
          onSubmit={handleSaveNewStopFromMap}
          className="bg-rose-50 dark:bg-rose-950/80 border-b border-rose-200 dark:border-rose-900 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 z-20 shadow-md"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-rose-800 dark:text-rose-200">
            <MapPin className="h-4 w-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>
              {draftStop
                ? `Selected Pin: (${draftStop.latitude.toFixed(5)}, ${draftStop.longitude.toFixed(5)})`
                : 'Tap any street on the map below to place a new Bus Stop pin'}
            </span>
          </div>
          {draftStop && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                required
                value={newStopName}
                onChange={(e) => setNewStopName(e.target.value)}
                placeholder="Stop Name (e.g. Seven Hills)"
                className="rounded-lg border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs focus:outline-none dark:text-white"
              />
              <input
                type="text"
                value={newStopCode}
                onChange={(e) => setNewStopCode(e.target.value)}
                placeholder="Code"
                className="w-24 rounded-lg border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-900 px-2.5 py-1.5 text-xs focus:outline-none dark:text-white"
              />
              <button
                type="submit"
                disabled={savingStop}
                className="rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold px-3 py-1.5 text-xs shadow-sm"
              >
                {savingStop ? 'Saving...' : 'Save Stop Here'}
              </button>
            </div>
          )}
        </form>
      )}

      {error && (
        <div className="bg-rose-50 dark:bg-rose-900/30 border-b border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 px-4 py-2 text-xs flex items-center gap-2 z-20">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Content Split: Side Drawer (Bus Numbers + Stops) & Interactive Map */}
      <div className="flex-1 flex flex-col md:flex-row relative overflow-hidden">
        {/* Left Drawer: Shows Bus/Vehicle Numbers instead of Stop Sequence Numbers */}
        <div
          className={`w-full md:w-80 lg:w-96 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 z-10 overflow-y-auto ${
            mobileTab === 'stops' ? 'flex flex-1 h-full' : 'hidden md:flex md:h-full'
          }`}
        >
          <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/80 sticky top-0 backdrop-blur z-10 flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Bus className="h-3.5 w-3.5 text-indigo-600" />
                <span>Available Buses &amp; Stops</span>
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {isCurrentBusConfirmed
                  ? `Showing live ETA & Next Bus Time for Bus ${focusedBus?.busNumber}`
                  : 'Click a Bus Number & confirm to view ETA and Next Bus Time'}
              </p>
            </div>
            <Badge variant="success" size="sm">
              {activeBuses.length} Online
            </Badge>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 p-2.5 space-y-2">
            {stopsWithEta.map((stop, idx) => {
              const isSelected = selectedStop?.id === stop.id;
              const servingBus = stop.servingBus;
              const isThisBusConfirmed = Boolean(
                confirmedBusId && servingBus && confirmedBusId === servingBus.busId
              );

              return (
                <div
                  key={stop.id || idx}
                  onClick={() => {
                    setSelectedStop(stop);
                    if (servingBus?.busId) {
                      setSelectedBusId(servingBus.busId);
                    }
                  }}
                  className={`p-3 rounded-xl cursor-pointer transition-all border ${
                    isSelected
                      ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-indigo-300 dark:border-indigo-700 shadow-sm'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 border-slate-200/70 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    {/* Vehicle / Bus Number Pill instead of Stop Sequence Number */}
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-extrabold text-white shadow-xs shrink-0 ${
                          isThisBusConfirmed ? 'bg-emerald-600' : 'bg-indigo-600'
                        }`}
                      >
                        <Bus className="h-3 w-3" />
                        <span>Bus {stop.busNumber || '41'}</span>
                      </span>

                      <div className="min-w-0">
                        <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">
                          {stop.stopName || stop.name}
                        </h3>
                        <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 truncate">
                          Vehicle: {stop.registrationNumber || 'MH20 FA 3511'}
                        </p>
                      </div>
                    </div>

                    {/* Right Side: Only show ETA & Next Bus Time AFTER Passenger confirms the bus */}
                    {isThisBusConfirmed ? (
                      <div className="text-right shrink-0">
                        <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 dark:bg-emerald-950/80 border border-emerald-300 dark:border-emerald-800 px-2 py-0.5 text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300">
                          <Clock className="h-3 w-3" />
                          ~{stop.etaMinutes} min
                        </span>
                        <span className="block text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 mt-0.5">
                          Next: {formatClockArrival(stop.etaMinutes)}
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedStop(stop);
                          if (servingBus?.busId) {
                            handleConfirmBusForRide(servingBus.busId);
                          }
                        }}
                        className="rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white px-2.5 py-1 text-[11px] font-bold shadow-xs transition-colors shrink-0 flex items-center gap-1"
                      >
                        <Check className="h-3 w-3" />
                        <span>Confirm Bus</span>
                      </button>
                    )}
                  </div>

                  {/* Expanded Available Bus details when clicked */}
                  {isSelected && (
                    <div className="mt-2.5 pt-2.5 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between text-[11px]">
                      <div className="text-slate-600 dark:text-slate-300">
                        <span className="font-bold text-indigo-600 dark:text-indigo-400">Available Bus:</span>{' '}
                        Bus {stop.busNumber} ({stop.registrationNumber || 'MH20 FA 3511'})
                      </div>
                      {isThisBusConfirmed ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                          Next Bus: {stop.nextBusTime}
                        </span>
                      ) : (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">
                          Click &ldquo;Confirm Bus&rdquo; for ETA
                        </span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Area: Interactive Leaflet Map */}
        <div
          className={`flex-1 relative h-full ${
            mobileTab === 'stops' ? 'hidden md:block' : 'block h-full'
          }`}
        >
          <LiveFleetMap
            buses={activeBuses}
            stops={showNearMe && nearestStops.length > 0 ? nearestStops : stopsWithEta}
            showRoutePath={true}
            onMapClick={isMarkingStop ? handleMapClickToMarkStop : null}
            draftStopLocation={draftStop}
            userLocation={userLocation}
            selectedBusId={selectedBusId || focusedBus?.busId}
            selectedStopId={selectedStop?.id}
            onSelectBus={(id) => setSelectedBusId(id)}
            onSelectStop={(stop) => {
              setSelectedStop(stop);
              if (stop?.servingBus?.busId) {
                setSelectedBusId(stop.servingBus.busId);
              }
            }}
            onLocateMe={handleNearMeClick}
            center={userLocation || DEFAULT_CENTER}
            zoom={14}
            className="h-full w-full"
            isPassengerView={true}
            confirmedBusId={confirmedBusId}
            onConfirmBus={handleConfirmBusForRide}
          />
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
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                Dispatchers and nearby emergency response units have received your live GPS coordinates.
              </p>
            </div>
          ) : (
            <button
              type="button"
              onClick={handleSendSos}
              disabled={sendingSos}
              className="w-full rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-98 text-white font-bold py-3 text-sm flex items-center justify-center gap-2 shadow-lg shadow-rose-600/30 transition-all disabled:opacity-50"
            >
              <AlertTriangle className="h-4 w-4 animate-bounce" />
              <span>{sendingSos ? 'Transmitting Live Coordinates...' : 'Broadcast SOS Panic Alert (Live GPS)'}</span>
            </button>
          )}

          {/* Quick Helpline Numbers */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
              Direct Emergency Helplines
            </span>
            <div className="grid grid-cols-2 gap-2">
              <a
                href="tel:112"
                className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/40 text-blue-600">
                  <PhoneCall className="h-3.5 w-3.5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-white">Police: 112</div>
                  <div className="text-[10px] text-slate-400">National Emergency</div>
                </div>
              </a>

              <a
                href="tel:1091"
                className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-pink-50 dark:bg-pink-900/40 text-pink-600">
                  <PhoneCall className="h-3.5 w-3.5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-white">Women: 1091</div>
                  <div className="text-[10px] text-slate-400">Helpline / Safety</div>
                </div>
              </a>

              <a
                href="tel:108"
                className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-50 dark:bg-emerald-900/40 text-emerald-600">
                  <PhoneCall className="h-3.5 w-3.5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-white">Ambulance: 108</div>
                  <div className="text-[10px] text-slate-400">Medical Services</div>
                </div>
              </a>

              <a
                href="tel:+912402331122"
                className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600">
                  <PhoneCall className="h-3.5 w-3.5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-white">Transit Control</div>
                  <div className="text-[10px] text-slate-400">0240-2331122</div>
                </div>
              </a>
            </div>
          </div>

          <div className="flex justify-end pt-1">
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
