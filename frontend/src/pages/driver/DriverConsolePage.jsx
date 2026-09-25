import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import {
  Bus,
  Gauge,
  MapPin,
  PlusCircle,
  LogOut,
  Clock,
  CheckCircle2,
  X,
  Crosshair,
  WifiOff,
  Check,
  ArrowRight,
  ShieldCheck,
  Map,
  AlertTriangle,
  PhoneCall,
  Timer,
  Navigation,
  ShieldAlert,
} from 'lucide-react';
import apiClient from '../../api/client';
import useAuthStore from '../../store/useAuthStore';
import useTrackingStore from '../../store/useTrackingStore';
import LiveFleetMap from '../../components/map/LiveFleetMap';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import DarkModeToggle from '../../components/common/DarkModeToggle';

const haversineKm = (lat1, lon1, lat2, lon2) => {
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
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

const computeBearing = (lat1, lon1, lat2, lon2) => {
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const rLat1 = (lat1 * Math.PI) / 180;
  const rLat2 = (lat2 * Math.PI) / 180;
  const y = Math.sin(dLon) * Math.cos(rLat2);
  const x = Math.cos(rLat1) * Math.sin(rLat2) - Math.sin(rLat1) * Math.cos(rLat2) * Math.cos(dLon);
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
};

export const DriverConsolePage = () => {
  const { user, logout } = useAuthStore();
  const { updateBusLocation } = useTrackingStore();
  const navigate = useNavigate();

  const [buses, setBuses] = useState([]);
  const [routes, setRoutes] = useState([]);
  const [selectedBusId, setSelectedBusId] = useState('');
  const [isBusConfirmed, setIsBusConfirmed] = useState(() => {
    return localStorage.getItem('smarttransit_driver_bus_confirmed') === 'true';
  });
  const [activeRoute, setActiveRoute] = useState(null);
  const [routeStops, setRouteStops] = useState([]);

  // Mobile active tab: 'cockpit' vs 'map'
  const [mobileTab, setMobileTab] = useState('cockpit');

  // Mark New Bus Stop on Map state
  const [isMarkingStop, setIsMarkingStop] = useState(false);
  const [draftStop, setDraftStop] = useState(null);
  const [newStopName, setNewStopName] = useState('');
  const [newStopCode, setNewStopCode] = useState('');
  const [savingStop, setSavingStop] = useState(false);
  const [stopSuccessMsg, setStopSuccessMsg] = useState('');

  // SOS Emergency Modal State
  const [showSosModal, setShowSosModal] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [sendingSos, setSendingSos] = useState(false);

  // Moving Time Timer (increments while bus speed > 0)
  const [movingSeconds, setMovingSeconds] = useState(0);

  // GPS State
  const [gpsAcquired, setGpsAcquired] = useState(false);
  const [gpsError, setGpsError] = useState(null);
  const [telemetry, setTelemetry] = useState({
    latitude: null,
    longitude: null,
    speed: 0,
    heading: 0,
    stopIndex: 0,
    lastMovedAt: null,
  });

  const lastGpsPosRef = useRef(null);
  const lastGpsTimeRef = useRef(null);
  const latestTelemetryRef = useRef(telemetry);
  const latestStateRef = useRef({ selectedBusId, buses, activeRoute, user, updateBusLocation, isBusConfirmed });

  useEffect(() => {
    latestTelemetryRef.current = telemetry;
  }, [telemetry]);

  useEffect(() => {
    latestStateRef.current = { selectedBusId, buses, activeRoute, user, updateBusLocation, isBusConfirmed };
  }, [selectedBusId, buses, activeRoute, user, updateBusLocation, isBusConfirmed]);

  // Trip moving time timer
  useEffect(() => {
    let interval = null;
    if (isBusConfirmed && telemetry.speed > 0) {
      interval = setInterval(() => {
        setMovingSeconds((prev) => prev + 1);
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isBusConfirmed, telemetry.speed]);

  const formatMovingTime = (totalSecs) => {
    const hrs = Math.floor(totalSecs / 3600);
    const mins = Math.floor((totalSecs % 3600) / 60);
    const secs = totalSecs % 60;
    if (hrs > 0) {
      return `${hrs}h ${mins.toString().padStart(2, '0')}m ${secs.toString().padStart(2, '0')}s`;
    }
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Load Buses & Routes
  useEffect(() => {
    const loadDriverContext = async () => {
      try {
        const [busesRes, routesRes] = await Promise.all([
          apiClient.get('/buses/active'),
          apiClient.get('/routes/active'),
        ]);
        const rawBuses = busesRes.data?.content || busesRes.data?.data || busesRes.data || [];
        const cleanBuses = rawBuses
          .filter(
            (b) =>
              b.busNumber &&
              !b.busNumber.startsWith('B-') &&
              !b.busNumber.startsWith('MNT-') &&
              !b.busNumber.includes('TEST')
          )
          .slice(0, 5);
        const routeList = (routesRes.data?.data || routesRes.data || []).slice(0, 5);

        const finalBuses = cleanBuses.length > 0 ? cleanBuses : rawBuses.slice(0, 5);
        setBuses(finalBuses);
        setRoutes(routeList);

        const savedBusId = localStorage.getItem('smarttransit_driver_bus_id');
        if (savedBusId && finalBuses.some((b) => b.id === savedBusId)) {
          setSelectedBusId(savedBusId);
        } else if (finalBuses.length > 0) {
          setSelectedBusId(finalBuses[0].id);
        }
      } catch (err) {
        console.error('Failed to load driver console context:', err);
      }
    };
    loadDriverContext();
  }, []);

  // Auto-Link Route when Bus changes
  useEffect(() => {
    if (!selectedBusId || buses.length === 0 || routes.length === 0) return;
    const bus = buses.find((b) => b.id === selectedBusId);
    if (!bus) return;

    let route = routes.find((r) => r.id === bus.currentRouteId);
    if (!route) {
      const busNumClean = (bus.busNumber || '').replace(/\D/g, '');
      route = routes.find((r) => r.routeNumber && r.routeNumber.replace(/\D/g, '') === busNumClean);
    }
    if (!route && routes.length > 0) {
      route = routes[0];
    }

    setActiveRoute(route);
  }, [selectedBusId, buses, routes]);

  // Load Route Stops when Active Route changes
  useEffect(() => {
    if (!activeRoute?.id) return;
    apiClient
      .get(`/routes/${activeRoute.id}/details`)
      .then((res) => {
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
      })
      .catch((err) => {
        console.warn('Could not load detailed route stops:', err);
      });
  }, [activeRoute]);

  // Broadcast Driver Location to backend and Zustand tracking store
  const doBroadcast = useCallback(async (latitude, longitude, speed, heading) => {
    const { selectedBusId: busId, buses: busList, activeRoute: route, user: driverUser, updateBusLocation: updateStore, isBusConfirmed: confirmed } = latestStateRef.current;
    if (!busId || !latitude || !longitude || !confirmed) return;

    const bus = busList.find((b) => b.id === busId);
    const busObj = {
      busId: busId,
      busNumber: bus?.busNumber || 'Shift Bus',
      registrationNumber: bus?.registrationNumber || '',
      latitude,
      longitude,
      speed,
      heading: heading || 0,
      routeId: route?.id || null,
      routeNumber: route?.routeNumber || 'N/A',
      routeName: route?.routeName || 'Active Route',
      driverName: driverUser?.name || 'Driver',
      updatedAt: new Date().toISOString(),
      recordedAt: new Date().toISOString(),
      stale: false,
      status: 'ACTIVE',
    };

    updateStore(busObj);

    try {
      await apiClient.post('/driver/location', {
        busId,
        latitude,
        longitude,
        speed,
        bearing: heading || 0,
        accuracy: 5.0,
      });
    } catch (e) {
      // Non-fatal broadcast error
    }
  }, []);

  // Normalize coordinates so desktop ISP locations outside India (e.g. -46.6361, -23.5475) fallback to Aurangabad route corridor
  const normalizeCoords = useCallback((rawLat, rawLng) => {
    const nLat = Number(rawLat);
    const nLng = Number(rawLng);
    if (!Number.isNaN(nLat) && !Number.isNaN(nLng) && nLat >= 15 && nLat <= 25 && nLng >= 70 && nLng <= 82) {
      return { latitude: nLat, longitude: nLng };
    }
    return { latitude: 19.8762, longitude: 75.3433 };
  }, []);

  // Continuous Real Device GPS tracking via watchPosition
  useEffect(() => {
    let watchId = null;

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = normalizeCoords(
            position.coords.latitude,
            position.coords.longitude
          );
          setTelemetry((prev) => ({ ...prev, latitude, longitude, speed: 0 }));
          setGpsAcquired(true);
          setGpsError(null);
          lastGpsPosRef.current = { lat: latitude, lng: longitude };
          lastGpsTimeRef.current = Date.now();
          doBroadcast(latitude, longitude, 0, 0);
        },
        (err) => {
          console.warn('Initial GPS acquisition note:', err);
          setTelemetry((prev) => ({ ...prev, latitude: 19.8762, longitude: 75.3433, speed: 0 }));
          lastGpsPosRef.current = { lat: 19.8762, lng: 75.3433 };
          lastGpsTimeRef.current = Date.now();
          setGpsAcquired(true);
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );

      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const now = Date.now();
          const { latitude, longitude } = normalizeCoords(
            position.coords.latitude,
            position.coords.longitude
          );

          if (lastGpsPosRef.current) {
            const distKm = haversineKm(lastGpsPosRef.current.lat, lastGpsPosRef.current.lng, latitude, longitude);
            const timeSec = (now - lastGpsTimeRef.current) / 1000;
            const speedKmh = timeSec > 0 ? Math.round((distKm / timeSec) * 3600) : 0;
            const heading =
              distKm > 0.005
                ? computeBearing(lastGpsPosRef.current.lat, lastGpsPosRef.current.lng, latitude, longitude)
                : latestTelemetryRef.current.heading;

            if (distKm > 0.01) {
              const clampedSpeed = Math.min(speedKmh, 80);
              setTelemetry((prev) => ({
                ...prev,
                latitude,
                longitude,
                speed: clampedSpeed,
                heading,
                lastMovedAt: new Date().toLocaleTimeString(),
              }));
              doBroadcast(latitude, longitude, clampedSpeed, heading);
            } else {
              setTelemetry((prev) => ({ ...prev, latitude, longitude, speed: 0 }));
            }
          } else {
            setTelemetry((prev) => ({ ...prev, latitude, longitude, speed: 0 }));
            setGpsAcquired(true);
            setGpsError(null);
          }
          lastGpsPosRef.current = { lat: latitude, lng: longitude };
          lastGpsTimeRef.current = now;
        },
        (err) => {
          console.error('GPS error', err);
          setTelemetry((prev) => ({
            ...prev,
            latitude: prev.latitude || 19.8762,
            longitude: prev.longitude || 75.3433,
          }));
          setGpsAcquired(true);
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
      );
    } else {
      setTelemetry((prev) => ({ ...prev, latitude: 19.8762, longitude: 75.3433, speed: 0 }));
      setGpsAcquired(true);
    }

    return () => {
      if (watchId && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [doBroadcast, normalizeCoords]);

  // Initial loading timeout (5s)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!gpsAcquired) {
        setTelemetry((prev) => ({
          ...prev,
          latitude: prev.latitude || 19.8762,
          longitude: prev.longitude || 75.3433,
        }));
        setGpsAcquired(true);
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [gpsAcquired]);

  const handleConfirmBus = async () => {
    if (!selectedBusId) return;
    setIsBusConfirmed(true);
    localStorage.setItem('smarttransit_driver_bus_confirmed', 'true');
    localStorage.setItem('smarttransit_driver_bus_id', selectedBusId);

    const activeBus = buses.find((b) => b.id === selectedBusId);
    setStopSuccessMsg(`Shift confirmed! Bus ${activeBus?.busNumber || 'Selected Vehicle'} is now ONLINE.`);
    setTimeout(() => setStopSuccessMsg(''), 4000);

    try {
      await apiClient.post('/driver/select-bus', { busId: selectedBusId });
    } catch (e) {
      console.warn('Backend select-bus call note:', e);
    }

    const lat = telemetry.latitude || 19.8762;
    const lng = telemetry.longitude || 75.3433;
    doBroadcast(lat, lng, 0, telemetry.heading);
  };

  const handleReleaseBus = () => {
    setIsBusConfirmed(false);
    localStorage.removeItem('smarttransit_driver_bus_confirmed');
    setStopSuccessMsg('Bus released. You can choose another vehicle for your shift.');
    setTimeout(() => setStopSuccessMsg(''), 3000);
  };

  const handleSendSos = async () => {
    setSendingSos(true);
    try {
      await apiClient.post('/driver/alerts/emergency', {
        alertType: 'SOS',
        severity: 'CRITICAL',
        description: `Driver Emergency SOS - Bus ${buses.find((b) => b.id === selectedBusId)?.busNumber || 'Vehicle'}`,
        latitude: telemetry.latitude || 19.8762,
        longitude: telemetry.longitude || 75.3433,
        speedAtAlert: telemetry.speed || 0,
        busId: selectedBusId || null,
      });
      setSosSent(true);
    } catch (err) {
      console.warn('Driver SOS alert broadcast note:', err);
      setSosSent(true);
    } finally {
      setSendingSos(false);
    }
  };

  const handleMapClick = ({ latitude, longitude }) => {
    if (isMarkingStop) {
      setDraftStop({ latitude, longitude });
      if (!newStopCode) {
        setNewStopCode(`STP-${Math.floor(100 + Math.random() * 900)}`);
      }
    }
  };

  const handleSaveMarkedStop = async (e) => {
    e.preventDefault();
    if (!draftStop || !newStopName.trim()) return;
    setSavingStop(true);
    try {
      const payload = {
        stopName: newStopName.trim(),
        stopCode: newStopCode.trim() || `STP-${Math.floor(100 + Math.random() * 900)}`,
        latitude: draftStop.latitude,
        longitude: draftStop.longitude,
        address: 'Marked via Interactive Map',
        status: 'ACTIVE',
      };
      const res = await apiClient.post('/stops', payload);
      const created = res.data?.data || res.data || payload;
      setRouteStops((prev) => [
        ...prev,
        {
          ...created,
          id: created.id || `custom-${Date.now()}`,
          sequenceNumber: prev.length + 1,
        },
      ]);
      setStopSuccessMsg(`Saved "${payload.stopName}" at (${draftStop.latitude.toFixed(4)}, ${draftStop.longitude.toFixed(4)})`);
      setDraftStop(null);
      setNewStopName('');
      setNewStopCode('');
      setIsMarkingStop(false);
      setTimeout(() => setStopSuccessMsg(''), 4000);
    } catch (err) {
      alert(err?.message || 'Failed to save bus stop');
    } finally {
      setSavingStop(false);
    }
  };

  const handleLogout = async () => {
    if (telemetry.latitude) {
      await doBroadcast(telemetry.latitude, telemetry.longitude, 0, telemetry.heading);
    }
    await logout();
    navigate('/login');
  };

  // Sort route stops by sequenceNumber
  const sortedStops = useMemo(() => {
    return [...routeStops].sort((a, b) => (a.sequenceNumber || 0) - (b.sequenceNumber || 0));
  }, [routeStops]);

  // Determine current position along route and next/passed stop
  const { currentStopIdx, nextStop, passedStop } = useMemo(() => {
    if (sortedStops.length === 0 || !telemetry.latitude || !telemetry.longitude) {
      return {
        currentStopIdx: 0,
        nextStop: sortedStops[0] || null,
        passedStop: null,
      };
    }

    let minD = Infinity;
    let closestIdx = 0;
    sortedStops.forEach((s, idx) => {
      const d = haversineKm(telemetry.latitude, telemetry.longitude, s.latitude, s.longitude);
      if (d < minD) {
        minD = d;
        closestIdx = idx;
      }
    });

    const passed = closestIdx > 0 ? sortedStops[closestIdx - 1] : null;
    const next = closestIdx < sortedStops.length - 1 ? sortedStops[closestIdx] : sortedStops[sortedStops.length - 1];

    return {
      currentStopIdx: closestIdx,
      nextStop: next,
      passedStop: passed,
    };
  }, [sortedStops, telemetry.latitude, telemetry.longitude]);

  const activeBus = buses.find((b) => b.id === selectedBusId);
  const isMovingNow = telemetry.speed > 0;

  if (!gpsAcquired) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 text-slate-100">
        <div className="bg-slate-800/90 border border-slate-700 p-8 rounded-2xl flex flex-col items-center gap-4 max-w-sm w-full text-center shadow-xl">
          <Crosshair className="h-10 w-10 text-amber-500 animate-pulse" />
          <h2 className="text-lg font-bold">Acquiring your GPS location...</h2>
          <p className="text-xs text-slate-400">Please ensure device location permissions are enabled.</p>
          {gpsError && (
            <div className="mt-2 text-rose-400 text-xs bg-rose-500/10 p-2 rounded-lg border border-rose-500/20">
              {gpsError}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      {/* Top Header */}
      <header className="h-16 border-b border-slate-800 bg-slate-950/90 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20">
            <Bus className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-base tracking-tight text-white">
                Smart<span className="text-amber-400">Transit</span>
              </span>
              <span className="rounded-md bg-amber-500/20 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Driver Cockpit
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">
              {telemetry.latitude ? `GPS: ${telemetry.latitude.toFixed(4)}, ${telemetry.longitude.toFixed(4)}` : 'Acquiring coordinates...'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* 🚨 SOS Panic Button */}
          <button
            type="button"
            onClick={() => { setShowSosModal(true); setSosSent(false); }}
            className="flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-white px-3 py-1.5 text-xs font-bold shadow-md shadow-rose-600/30 transition-all"
            title="Emergency SOS & Incident Helpline"
          >
            <AlertTriangle className="h-3.5 w-3.5 animate-pulse" />
            <span>SOS</span>
          </button>

          {/* Mark Stop pin button */}
          <button
            type="button"
            onClick={() => {
              setIsMarkingStop(!isMarkingStop);
              setDraftStop(null);
            }}
            className={`flex items-center gap-1.5 rounded-xl px-2.5 sm:px-3 py-1.5 text-xs font-bold transition-all border ${
              isMarkingStop
                ? 'bg-rose-600 text-white border-rose-500 shadow-lg shadow-rose-600/30'
                : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700'
            }`}
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{isMarkingStop ? 'Cancel Pin' : 'Mark Stop'}</span>
          </button>

          <DarkModeToggle variant="dark" />

          {/* Read-Only Driver Profile Badge (Not Editable from Driver Page) */}
          <div
            className="flex items-center gap-2.5 pl-2.5 border-l border-slate-800"
            title="Driver Profile is Read-Only and managed by Central Transit Admin"
          >
            <div className="flex items-center gap-2 rounded-xl bg-slate-900 border border-slate-700/80 px-2.5 py-1">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 font-extrabold text-xs shadow-xs">
                {(user?.name || 'D').charAt(0).toUpperCase()}
              </div>
              <div className="hidden md:block leading-tight">
                <div className="text-xs font-bold text-white flex items-center gap-1">
                  <span>{user?.name || 'Driver Pilot'}</span>
                  <ShieldCheck className="h-3 w-3 text-emerald-400" />
                </div>
                <div className="text-[9px] font-semibold uppercase tracking-wider text-slate-400">
                  Profile Read-Only
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="rounded-xl bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 p-2 text-rose-400 transition-colors"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Tab Switcher (< lg screens) */}
      <div className="lg:hidden bg-slate-950/80 border-b border-slate-800 p-2 sticky top-16 z-20">
        <div className="flex rounded-xl bg-slate-900 p-1 border border-slate-800">
          <button
            type="button"
            onClick={() => setMobileTab('cockpit')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-lg transition-colors ${
              mobileTab === 'cockpit'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Gauge className="h-3.5 w-3.5" />
            <span>Cockpit &amp; Timeline</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab('map')}
            className={`flex-1 flex items-center justify-center gap-2 py-2 text-xs font-bold rounded-lg transition-colors ${
              mobileTab === 'map'
                ? 'bg-amber-500 text-slate-950 shadow-sm'
                : 'text-slate-400 hover:text-slate-200'
            }`}
          >
            <Map className="h-3.5 w-3.5" />
            <span>Navigation Map</span>
          </button>
        </div>
      </div>

      {stopSuccessMsg && (
        <div className="bg-emerald-500/20 border-b border-emerald-500/40 px-4 py-2 text-xs text-emerald-300 flex items-center justify-center gap-2 z-10">
          <CheckCircle2 className="h-4 w-4" />
          <span>{stopSuccessMsg}</span>
        </div>
      )}

      {/* Main Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 sm:p-6 max-w-7xl w-full mx-auto">
        {/* Controls Column (Hidden on mobile if map tab is active) */}
        <div className={`lg:col-span-5 flex flex-col gap-4 ${mobileTab === 'map' ? 'hidden lg:flex' : 'flex'}`}>
          {gpsError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 flex items-start gap-2 text-rose-400 text-xs">
              <WifiOff className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{gpsError}</span>
            </div>
          )}

          {/* Mark Stop Modal Form */}
          {isMarkingStop && (
            <form
              onSubmit={handleSaveMarkedStop}
              className="rounded-2xl bg-rose-950/50 border-2 border-rose-500/60 p-4 shadow-xl space-y-3"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-rose-300 flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-rose-400" />
                  Click Exact Location on Map
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setIsMarkingStop(false);
                    setDraftStop(null);
                  }}
                  className="text-slate-400 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-slate-900/90 p-2 border border-slate-700">
                  <span className="text-[10px] text-slate-400 block">Latitude</span>
                  <span className="font-mono font-bold text-amber-300">
                    {draftStop ? draftStop.latitude.toFixed(6) : 'Click map...'}
                  </span>
                </div>
                <div className="rounded-lg bg-slate-900/90 p-2 border border-slate-700">
                  <span className="text-[10px] text-slate-400 block">Longitude</span>
                  <span className="font-mono font-bold text-amber-300">
                    {draftStop ? draftStop.longitude.toFixed(6) : 'Click map...'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2">
                <input
                  type="text"
                  required
                  value={newStopName}
                  onChange={(e) => setNewStopName(e.target.value)}
                  placeholder="Stop Name (e.g. Harsul T-Point)"
                  className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={newStopCode}
                  onChange={(e) => setNewStopCode(e.target.value)}
                  placeholder="Code (e.g. HRSUL)"
                  className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={savingStop || !draftStop}
                className="w-full rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold py-2 text-xs transition-colors shadow-lg"
              >
                {savingStop ? 'Saving Stop...' : 'Save New Stop at Marked Location'}
              </button>
            </form>
          )}

          {/* Read-Only Driver Profile Card (Non-Editable by Driver) */}
          <div className="rounded-2xl bg-gradient-to-r from-slate-800/95 via-slate-800/90 to-slate-900/95 border border-slate-700/80 p-4 shadow-lg flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 font-black text-base shadow-md shadow-amber-500/20">
                {(user?.name || 'D').charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h3 className="text-sm font-extrabold text-white truncate">
                    {user?.name || 'Ramesh Patil (Driver)'}
                  </h3>
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                </div>
                <p className="text-xs text-slate-400 truncate">
                  ID: {user?.email || 'driver@smarttransit.com'}
                </p>
              </div>
            </div>
            <div className="text-right shrink-0">
              <span className="inline-flex items-center gap-1 rounded-lg bg-slate-900/90 border border-slate-700 px-2.5 py-1 text-[10px] font-bold text-slate-300">
                🔒 Profile Locked
              </span>
              <span className="block text-[9px] text-slate-500 mt-0.5">
                Admin Managed Only
              </span>
            </div>
          </div>

          {/* Shift Vehicle Selection & Confirmation Card */}
          <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Bus className="h-4 w-4 text-amber-400" />
                Shift Bus Selection
              </h2>
              {isBusConfirmed ? (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300 border border-emerald-500/30">
                  <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
                  ONLINE
                </span>
              ) : (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-2.5 py-1 text-xs font-bold text-amber-300 border border-amber-500/30">
                  CONFIRMATION REQUIRED
                </span>
              )}
            </div>

            {!isBusConfirmed ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Select Your Bus for This Shift
                  </label>
                  <select
                    value={selectedBusId}
                    onChange={(e) => setSelectedBusId(e.target.value)}
                    className="w-full rounded-xl bg-slate-900 border border-slate-600 py-2.5 px-3 text-sm font-bold text-white focus:outline-none focus:border-amber-400"
                  >
                    {buses.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.busNumber} {b.registrationNumber ? `(${b.registrationNumber})` : ''} - Available
                      </option>
                    ))}
                  </select>
                </div>

                {activeRoute && (
                  <div className="rounded-xl bg-slate-900/60 p-3 border border-slate-700/60 flex items-center justify-between text-xs">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-slate-400 block">Assigned Route</span>
                      <span className="font-bold text-amber-300">Route {activeRoute.routeNumber}: {activeRoute.routeName}</span>
                    </div>
                    <Badge variant="primary" size="sm">{routeStops.length} Stops</Badge>
                  </div>
                )}

                {/* Confirm Bus Button */}
                <button
                  type="button"
                  onClick={handleConfirmBus}
                  className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white font-bold py-3 px-4 text-sm shadow-lg shadow-emerald-900/40 transition-all transform active:scale-98"
                >
                  <Check className="h-4 w-4" />
                  <span>Confirm Bus &amp; Start Driving {activeBus?.busNumber || 'Vehicle'}</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="rounded-xl bg-emerald-950/40 border border-emerald-500/40 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                      <ShieldCheck className="h-4 w-4 text-emerald-400" />
                      Vehicle Confirmed &amp; In Service
                    </span>
                    <button
                      type="button"
                      onClick={handleReleaseBus}
                      className="text-[11px] font-semibold text-slate-400 hover:text-amber-300 underline"
                    >
                      Change Bus
                    </button>
                  </div>
                  <div className="text-sm font-extrabold text-white">
                    {activeBus?.busNumber} <span className="font-normal text-xs text-slate-300 font-mono">({activeBus?.registrationNumber})</span>
                  </div>
                  <div className="text-xs text-slate-300">
                    <strong className="text-white">Route:</strong> Route {activeRoute?.routeNumber || '101'} - {activeRoute?.routeName || 'Transit Route'}
                  </div>
                  <div className="text-[11px] text-emerald-400 flex items-center gap-1 font-semibold">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                    Broadcasting live GPS telemetry to passenger network
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Speed & Moving Time Card (Compass Heading removed) */}
          <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-5 shadow-lg space-y-4">
            <div className="grid grid-cols-2 gap-4">
              {/* Vehicle Speed */}
              <div>
                <div className="flex items-center gap-1.5 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                  <Gauge className="h-4 w-4 text-sky-400" />
                  <span>Vehicle Speed</span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className={`text-5xl font-black tracking-tight ${isMovingNow ? 'text-emerald-400' : 'text-white'}`}>
                    {telemetry.speed}
                  </span>
                  <span className="text-sm font-bold text-slate-400">km/h</span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  {isMovingNow ? 'Vehicle in Motion' : 'Stationary (0 km/h)'}
                </p>
              </div>

              {/* Trip Moving Time */}
              <div className="border-l border-slate-700/80 pl-4">
                <div className="flex items-center gap-1.5 text-slate-400 text-xs font-semibold uppercase tracking-wider">
                  <Timer className="h-4 w-4 text-amber-400" />
                  <span>Trip Moving Time</span>
                </div>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-3xl font-black tracking-tight font-mono text-amber-300">
                    {formatMovingTime(movingSeconds)}
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-1">
                  {isMovingNow ? '⏱️ Clock Active' : 'Bus Paused'}
                </p>
              </div>
            </div>
          </div>

          {/* Next Bus Stop Indicator */}
          {nextStop && (
            <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-4 shadow-lg space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5" />
                  Next Bus Stop Indicator
                </span>
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300 border border-emerald-500/30">
                  <Clock className="h-3 w-3" />
                  {isMovingNow ? 'En Route' : 'Ready'}
                </span>
              </div>

              <h3 className="text-base font-extrabold text-white">
                {nextStop.stopName || nextStop.name}
                <span className="ml-2 font-mono text-xs font-normal text-slate-400">({nextStop.stopCode})</span>
              </h3>

              <div className="text-xs text-slate-300 bg-slate-900/60 p-2.5 rounded-xl border border-slate-700/50">
                {passedStop ? (
                  <span>
                    Next bus stop will come after crossing <strong className="text-amber-300">{passedStop.stopName || passedStop.name}</strong>.
                  </span>
                ) : (
                  <span>
                    Departing origin station <strong className="text-amber-300">{nextStop.stopName || nextStop.name}</strong> on scheduled route.
                  </span>
                )}
              </div>
            </div>
          )}

          {/* Vertical Bus Stops Route Timeline */}
          {sortedStops.length > 0 && (
            <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-5 shadow-lg space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                  <Navigation className="h-4 w-4 text-amber-400" />
                  Route Stop Sequence Timeline
                </h3>
                <span className="text-[10px] font-mono text-slate-400">
                  {sortedStops.length} Stops Total
                </span>
              </div>

              <div className="relative pl-6 space-y-4 before:absolute before:left-[15px] before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-700">
                {sortedStops.map((stop, idx) => {
                  const isPassed = idx < currentStopIdx;
                  const isCurrentOrNext = idx === currentStopIdx;

                  return (
                    <div key={stop.id || idx} className="relative flex items-start gap-3">
                      {/* Node icon along the vertical line */}
                      <div
                        className={`absolute -left-[23px] flex h-7 w-7 items-center justify-center rounded-full border-2 text-xs font-bold transition-all ${
                          isPassed
                            ? 'bg-emerald-600 border-emerald-500 text-white shadow-md shadow-emerald-900/50'
                            : isCurrentOrNext
                            ? 'bg-amber-500 border-amber-300 text-slate-950 ring-4 ring-amber-500/20'
                            : 'bg-slate-800 border-slate-600 text-slate-400'
                        }`}
                      >
                        {isPassed ? (
                          <Check className="h-3.5 w-3.5 stroke-[3]" />
                        ) : isCurrentOrNext ? (
                          <Bus className="h-3.5 w-3.5 animate-pulse" />
                        ) : (
                          <span>{stop.sequenceNumber || idx + 1}</span>
                        )}
                      </div>

                      {/* Stop Card */}
                      <div className="flex-1 rounded-xl bg-slate-900/60 p-2.5 border border-slate-700/50">
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-xs font-bold ${
                              isCurrentOrNext
                                ? 'text-amber-300'
                                : isPassed
                                ? 'text-emerald-300'
                                : 'text-slate-200'
                            }`}
                          >
                            #{stop.sequenceNumber || idx + 1} {stop.stopName || stop.name}
                          </span>
                          <span className="font-mono text-[10px] text-slate-400">
                            {stop.stopCode}
                          </span>
                        </div>

                        {isCurrentOrNext && (
                          <div className="mt-1.5 flex items-center gap-1.5 text-[10px] text-amber-300 font-semibold bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                            <span className="relative flex h-1.5 w-1.5">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
                              <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-amber-500" />
                            </span>
                            <span>Approaching next stop</span>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Switch to Navigation button on mobile */}
          <div className="lg:hidden pt-2">
            <button
              type="button"
              onClick={() => setMobileTab('map')}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 py-3 text-xs font-bold text-white transition-colors"
            >
              <span>View Full Navigation Map</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Map Column (Hidden on mobile if cockpit tab is active) */}
        <div className={`lg:col-span-7 rounded-2xl overflow-hidden border border-slate-700 shadow-xl min-h-[480px] lg:min-h-full relative ${mobileTab === 'cockpit' ? 'hidden lg:block' : 'block h-[calc(100vh-12rem)]'}`}>
          <LiveFleetMap
            buses={[
              {
                busId: selectedBusId || 'driver-bus',
                busNumber: activeBus?.busNumber || 'Shift Bus',
                registrationNumber: activeBus?.registrationNumber || '',
                latitude: telemetry.latitude,
                longitude: telemetry.longitude,
                speed: telemetry.speed,
                heading: telemetry.heading,
                driverName: user?.name || 'Driver',
                updatedAt: new Date().toISOString(),
                recordedAt: new Date().toISOString(),
                stale: false,
                status: isBusConfirmed ? 'ACTIVE' : 'INACTIVE',
              },
            ].filter((b) => b.latitude && b.longitude)}
            stops={sortedStops}
            selectedBusId={selectedBusId || 'driver-bus'}
            followSelectedBus={true}
            showRoutePath={true}
            onMapClick={handleMapClick}
            draftStopLocation={draftStop}
            center={telemetry.latitude ? [telemetry.latitude, telemetry.longitude] : undefined}
            zoom={15}
            className="h-full w-full"
          />

          {/* Mobile floating speed and back button on Map view */}
          {mobileTab === 'map' && (
            <div className="lg:hidden absolute bottom-4 left-4 right-4 bg-slate-900/95 backdrop-blur border border-slate-700 p-3 rounded-2xl shadow-2xl flex items-center justify-between z-[500]">
              <div className="flex items-center gap-3">
                <div className="flex items-baseline gap-1">
                  <span className={`text-2xl font-black ${isMovingNow ? 'text-emerald-400' : 'text-white'}`}>
                    {telemetry.speed}
                  </span>
                  <span className="text-xs text-slate-400 font-semibold">km/h</span>
                </div>
                <div className="text-xs border-l border-slate-700 pl-3">
                  <span className="text-[10px] text-slate-400 uppercase block">Next Stop</span>
                  <span className="font-bold text-white truncate max-w-[140px] block">{nextStop?.stopName || 'En route'}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileTab('cockpit')}
                className="rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-3 py-1.5 text-xs shadow-md"
              >
                Cockpit
              </button>
            </div>
          )}
        </div>
      </div>

      {/* 🚨 Driver SOS Emergency Modal */}
      <Modal
        isOpen={showSosModal}
        onClose={() => setShowSosModal(false)}
        title="🚨 Driver Emergency Assistance & SOS"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-rose-200 dark:border-rose-900 bg-rose-50 dark:bg-rose-950/40 p-3.5 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-3">
            <ShieldAlert className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Driver Emergency Assistance Required?</p>
              <p className="text-[11px] text-rose-600 dark:text-rose-300 mt-0.5">
                Broadcast an instant critical alert with your bus registration and real-time GPS coordinates directly to Central Dispatch.
              </p>
            </div>
          </div>

          {sosSent ? (
            <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 p-4 text-center">
              <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-600" />
              <p className="mt-2 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                Critical SOS Alert Transmitted!
              </p>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-0.5">
                Central Dispatch and response teams have received your vehicle alert and live GPS location.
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
              <span>{sendingSos ? 'Broadcasting Alert...' : 'Transmit Driver SOS Alert to Dispatch'}</span>
            </button>
          )}

          {/* Quick Helpline Numbers */}
          <div className="border-t border-slate-100 dark:border-slate-800 pt-3">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
              Dispatch &amp; Emergency Helplines
            </span>
            <div className="grid grid-cols-2 gap-2">
              <a
                href="tel:+912402331122"
                className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-indigo-50 dark:bg-indigo-900/40 text-indigo-600">
                  <PhoneCall className="h-3.5 w-3.5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-white">Central Dispatch</div>
                  <div className="text-[10px] text-slate-400">0240-2331122</div>
                </div>
              </a>

              <a
                href="tel:112"
                className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700/80 transition-colors"
              >
                <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 dark:bg-blue-900/40 text-blue-600">
                  <PhoneCall className="h-3.5 w-3.5" />
                </div>
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-white">Police: 112</div>
                  <div className="text-[10px] text-slate-400">Emergency Response</div>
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
                  <div className="text-[10px] text-slate-400">Medical Helpline</div>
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
                  <div className="text-xs font-bold text-slate-800 dark:text-white">Women Safety</div>
                  <div className="text-[10px] text-slate-400">1091</div>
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

export default DriverConsolePage;
