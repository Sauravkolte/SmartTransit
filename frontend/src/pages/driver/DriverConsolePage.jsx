import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import {
  Bus,
  Navigation,
  Gauge,
  Compass,
  MapPin,
  PlusCircle,
  LogOut,
  Clock,
  CheckCircle2,
  X,
  ArrowUpRight,
  Crosshair,
} from 'lucide-react';
import apiClient from '../../api/client';
import useAuthStore from '../../store/useAuthStore';
import useTrackingStore from '../../store/useTrackingStore';
import LiveFleetMap from '../../components/map/LiveFleetMap';
import Badge from '../../components/common/Badge';

const HARSUL_T_POINT = { latitude: 19.9126, longitude: 75.3438 };

const haversineKm = (lat1, lon1, lat2, lon2) => {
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
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [routeStops, setRouteStops] = useState([]);

  // Mark New Bus Stop on Map state
  const [isMarkingStop, setIsMarkingStop] = useState(false);
  const [draftStop, setDraftStop] = useState(null);
  const [newStopName, setNewStopName] = useState('');
  const [newStopCode, setNewStopCode] = useState('');
  const [savingStop, setSavingStop] = useState(false);
  const [stopSuccessMsg, setStopSuccessMsg] = useState('');

  // Bus strictly starts at Harsul T-Point (19.9126, 75.3438) with 0 km/h speed!
  // It NEVER moves unless the driver moves it (via GPS, clicking map, or stepping forward).
  const [telemetry, setTelemetry] = useState({
    latitude: HARSUL_T_POINT.latitude,
    longitude: HARSUL_T_POINT.longitude,
    speed: 0,
    heading: 0,
    stopIndex: 0,
    lastMovedAt: null,
  });
  const [statusMessage, setStatusMessage] = useState(
    'Stationary at Harsul T-Point (0 km/h) — Bus only moves when Driver moves location'
  );

  const roadPointsRef = useRef([]);
  const roadCursorRef = useRef(0);
  const pendingDriverTargetRef = useRef(null);
  const lastCommittedPosRef = useRef({
    latitude: HARSUL_T_POINT.latitude,
    longitude: HARSUL_T_POINT.longitude,
  });

  // Load clean 5 Buses & 5 Routes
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

        setBuses(cleanBuses.length > 0 ? cleanBuses : rawBuses.slice(0, 5));
        setRoutes(routeList);

        if (cleanBuses.length > 0) setSelectedBusId(cleanBuses[0].id);
        if (routeList.length > 0) setSelectedRouteId(routeList[0].id);
      } catch (err) {
        console.error('Failed to load driver console context:', err);
      }
    };
    loadDriverContext();
  }, []);

  // Load route stops (starting at Harsul T-Point)
  useEffect(() => {
    if (!selectedRouteId) return;
    const loadStops = async () => {
      try {
        const res = await apiClient.get(`/routes/${selectedRouteId}/details`);
        const stops = res.data?.data?.stops || res.data?.stops || [];
        setRouteStops(stops);
        roadCursorRef.current = 0;
        if (stops.length > 0) {
          const startLat = stops[0].latitude || HARSUL_T_POINT.latitude;
          const startLng = stops[0].longitude || HARSUL_T_POINT.longitude;
          lastCommittedPosRef.current = { latitude: startLat, longitude: startLng };
          pendingDriverTargetRef.current = null;
          setTelemetry({
            latitude: startLat,
            longitude: startLng,
            speed: 0,
            heading: 0,
            stopIndex: 0,
            lastMovedAt: null,
          });
        }
      } catch (err) {
        console.warn('Could not load route stops:', err);
      }
    };
    loadStops();
  }, [selectedRouteId]);

  const broadcastPing = async (lat, lng, speed, heading) => {
    if (!selectedBusId) return;
    const activeBus = buses.find((b) => b.id === selectedBusId);
    const activeRoute = routes.find((r) => r.id === selectedRouteId);

    try {
      await apiClient.post('/driver/location', {
        busId: selectedBusId,
        latitude: lat,
        longitude: lng,
        speed,
        bearing: heading,
        accuracy: 3.5,
      });
    } catch (e) {
      // Fallback local store update
    }

    updateBusLocation({
      busId: selectedBusId,
      busNumber: activeBus?.busNumber || 'CSB-101 (Harsul T-Point)',
      registrationNumber: activeBus?.registrationNumber,
      latitude: lat,
      longitude: lng,
      speed,
      heading,
      routeId: selectedRouteId,
      routeNumber: activeRoute?.routeNumber,
      routeName: activeRoute?.routeName,
      driverName: user?.name || 'Rajesh Patil',
      recordedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      stale: speed === 0,
    });
  };

  // Watch real device GPS movement AND run the 4-second (3-5s) location sync loop!
  // If the driver has NOT moved during the 4-second interval, speed automatically drops to 0 km/h!
  useEffect(() => {
    let watchId = null;
    if ('geolocation' in navigator) {
      watchId = navigator.geolocation.watchPosition(
        (pos) => {
          const { latitude, longitude, speed: gpsSpeed } = pos.coords;
          const distKm = haversineKm(
            lastCommittedPosRef.current.latitude,
            lastCommittedPosRef.current.longitude,
            latitude,
            longitude
          );
          // Only queue real GPS move if device physically moved > 15 meters (prevents indoor GPS jitter)
          if (distKm > 0.015 && gpsSpeed && gpsSpeed > 0.5) {
            pendingDriverTargetRef.current = { latitude, longitude };
          }
        },
        null,
        { enableHighAccuracy: true, maximumAge: 3000 }
      );
    }

    // 4-Second (3 to 5s) Driver Location Sync Interval
    const syncTimer = setInterval(() => {
      const target = pendingDriverTargetRef.current;
      const prev = lastCommittedPosRef.current;

      if (target) {
        const distKm = haversineKm(prev.latitude, prev.longitude, target.latitude, target.longitude);
        if (distKm > 0.002) {
          const heading = Math.round(computeBearing(prev.latitude, prev.longitude, target.latitude, target.longitude));
          // Calculate speed over the 4-second interval (clamped to realistic city bus speed 18-42 km/h)
          const computedSpeed = Math.min(42, Math.max(18, Math.round((distKm / (4 / 3600)) * 0.25)));

          lastCommittedPosRef.current = { latitude: target.latitude, longitude: target.longitude };
          pendingDriverTargetRef.current = null;

          // Find closest stop on route
          let closestIdx = 0;
          let minD = Infinity;
          routeStops.forEach((s, idx) => {
            const d = haversineKm(target.latitude, target.longitude, s.latitude, s.longitude);
            if (d < minD) {
              minD = d;
              closestIdx = idx;
            }
          });

          setTelemetry({
            latitude: target.latitude,
            longitude: target.longitude,
            speed: computedSpeed,
            heading,
            stopIndex: closestIdx,
            lastMovedAt: new Date().toLocaleTimeString(),
          });
          setStatusMessage(
            `Driver Location Updated (4s cycle) — Moving at ${computedSpeed} km/h`
          );
          broadcastPing(target.latitude, target.longitude, computedSpeed, heading);
          return;
        }
      }

      // No movement in this 4-second window -> Strictly 0 km/h (Stationary)!
      setTelemetry((curr) => {
        if (curr.speed !== 0) {
          broadcastPing(curr.latitude, curr.longitude, 0, 0);
          setStatusMessage('Driver Stationary (0 km/h) — Waiting for driver movement');
          return { ...curr, speed: 0, heading: 0 };
        }
        return curr;
      });
    }, 4000);

    return () => {
      if (watchId) navigator.geolocation.clearWatch(watchId);
      clearInterval(syncTimer);
    };
  }, [selectedBusId, selectedRouteId, routeStops]);

  // Manual Driver Move Action: Step Bus Forward Along Route (triggers movement for the 4s window)
  const handleStepDriverLocationForward = () => {
    const pts =
      roadPointsRef.current && roadPointsRef.current.length > 1
        ? roadPointsRef.current
        : routeStops.map((s) => [s.latitude, s.longitude]);
    if (pts.length < 2) return;

    const nextCursor = (roadCursorRef.current + 4) % pts.length;
    roadCursorRef.current = nextCursor;
    const [nextLat, nextLng] = pts[nextCursor];

    const prev = lastCommittedPosRef.current;
    const heading = Math.round(computeBearing(prev.latitude, prev.longitude, nextLat, nextLng));
    const speed = 32;

    lastCommittedPosRef.current = { latitude: nextLat, longitude: nextLng };
    pendingDriverTargetRef.current = null;

    setTelemetry({
      latitude: nextLat,
      longitude: nextLng,
      speed,
      heading,
      stopIndex: Math.min(routeStops.length - 1, Math.floor((nextCursor / pts.length) * routeStops.length)),
      lastMovedAt: new Date().toLocaleTimeString(),
    });
    setStatusMessage(`Driver Moved Bus to (${nextLat.toFixed(4)}, ${nextLng.toFixed(4)}) — ${speed} km/h`);
    broadcastPing(nextLat, nextLng, speed, heading);
  };

  // Handle Map Click: Either Mark New Bus Stop OR Move Driver Bus to that exact point!
  const handleMapClick = ({ latitude, longitude }) => {
    if (isMarkingStop) {
      setDraftStop({ latitude, longitude });
      if (!newStopCode) {
        setNewStopCode(`STP-${Math.floor(100 + Math.random() * 900)}`);
      }
      return;
    }

    // Driver clicked on the map to move their bus location!
    const prev = lastCommittedPosRef.current;
    const distKm = haversineKm(prev.latitude, prev.longitude, latitude, longitude);
    const heading = distKm > 0.001 ? Math.round(computeBearing(prev.latitude, prev.longitude, latitude, longitude)) : 0;
    const speed = distKm > 0.001 ? 30 : 0;

    lastCommittedPosRef.current = { latitude, longitude };
    pendingDriverTargetRef.current = null;

    setTelemetry((curr) => ({
      ...curr,
      latitude,
      longitude,
      speed,
      heading,
      lastMovedAt: new Date().toLocaleTimeString(),
    }));
    setStatusMessage(`Driver Moved Bus to (${latitude.toFixed(4)}, ${longitude.toFixed(4)}) — Auto-zeros in 4s if stopped`);
    broadcastPing(latitude, longitude, speed, heading);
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
      setStopSuccessMsg(`Saved "${payload.stopName}" at (${draftStop.latitude}, ${draftStop.longitude})`);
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
    await broadcastPing(telemetry.latitude, telemetry.longitude, 0, 0);
    await logout();
    navigate('/login');
  };

  const activeBus = buses.find((b) => b.id === selectedBusId);
  const nextStop = routeStops[telemetry.stopIndex] || routeStops[0];
  const isMovingNow = telemetry.speed > 0;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      {/* Driver Cockpit Top Bar */}
      <header className="h-16 border-b border-slate-800 bg-slate-950/90 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20">
            <Compass className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-base tracking-tight text-white">
                Smart<span className="text-amber-400">Transit</span>
              </span>
              <span className="rounded-md bg-amber-500/20 border border-amber-500/30 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                Driver Cockpit (4s GPS Sync)
              </span>
            </div>
            <p className="text-[11px] text-slate-400 hidden sm:block">{statusMessage}</p>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setIsMarkingStop(!isMarkingStop);
              setDraftStop(null);
            }}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all border ${
              isMarkingStop
                ? 'bg-rose-600 text-white border-rose-500 shadow-lg shadow-rose-600/30'
                : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border-slate-700'
            }`}
          >
            <PlusCircle className="h-3.5 w-3.5" />
            <span>{isMarkingStop ? 'Cancel Stop Pin' : 'Mark New Bus Stop'}</span>
          </button>

          <NavLink
            to="/"
            className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors"
          >
            Passenger Map
          </NavLink>

          <div className="flex items-center gap-2 pl-2 border-l border-slate-800">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-amber-500 text-slate-950 font-bold text-sm">
              {(user?.name || 'D').charAt(0).toUpperCase()}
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

      {stopSuccessMsg && (
        <div className="bg-emerald-500/20 border-b border-emerald-500/40 px-4 py-2 text-xs text-emerald-300 flex items-center justify-center gap-2">
          <CheckCircle2 className="h-4 w-4" />
          <span>{stopSuccessMsg}</span>
        </div>
      )}

      {/* Main Driver Cockpit Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 sm:p-6 max-w-7xl w-full mx-auto">
        {/* Left Control Column */}
        <div className="lg:col-span-5 flex flex-col gap-4">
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
                    {draftStop ? draftStop.latitude : 'Click map...'}
                  </span>
                </div>
                <div className="rounded-lg bg-slate-900/90 p-2 border border-slate-700">
                  <span className="text-[10px] text-slate-400 block">Longitude</span>
                  <span className="font-mono font-bold text-amber-300">
                    {draftStop ? draftStop.longitude : 'Click map...'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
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
                disabled={!draftStop || savingStop}
                className="w-full rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-bold py-2.5 text-xs shadow-md transition-all"
              >
                {savingStop ? 'Saving Stop...' : 'Save Bus Stop at Marked Map Location'}
              </button>
            </form>
          )}

          {/* Assignment & Manual Driver Movement Card */}
          <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Bus className="h-4 w-4 text-amber-400" />
                Shift Vehicle &amp; Route (5 Active)
              </h2>
              <Badge variant={isMovingNow ? 'success' : 'warning'} size="sm" dot>
                {isMovingNow ? `MOVING (${telemetry.speed} KM/H)` : 'STATIONARY (0 KM/H)'}
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">Assigned Bus (5 Buses)</label>
                <select
                  value={selectedBusId}
                  onChange={(e) => setSelectedBusId(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
                >
                  {buses.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.busNumber} ({b.registrationNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">Assigned Route (5 Routes)</label>
                <select
                  value={selectedRouteId}
                  onChange={(e) => setSelectedRouteId(e.target.value)}
                  className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
                >
                  {routes.map((r) => (
                    <option key={r.id} value={r.id}>
                      Route {r.routeNumber}: {r.routeName}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Driver Controlled Movement Buttons */}
            <div className="pt-2 space-y-2">
              <button
                type="button"
                onClick={handleStepDriverLocationForward}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-3 px-4 text-xs shadow-lg shadow-emerald-500/20 transition-all active:scale-[0.99]"
              >
                <ArrowUpRight className="h-4 w-4" />
                <span>Move Driver Location Along Route (4s GPS Update)</span>
              </button>
              <p className="text-[11px] text-slate-400 text-center">
                Tip: You can also <strong>click any street spot on the map</strong> to move the bus there. If you do not move for 4 seconds, speed automatically resets to <strong>0 km/h</strong>.
              </p>
            </div>
          </div>

          {/* Live Telemetry Gauges — Strictly 0 km/h unless driver moved in the last 4 seconds */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Current Speed</span>
                <Gauge className="h-4 w-4 text-sky-400" />
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-white">{telemetry.speed}</span>
                <span className="text-xs font-semibold text-slate-400">km/h</span>
              </div>
              <span className="mt-2 text-[11px] text-slate-400">
                {isMovingNow
                  ? `Moved at ${telemetry.lastMovedAt}`
                  : 'Stationary (0 km/h — No Driver Movement)'}
              </span>
            </div>

            <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Compass Heading</span>
                <Navigation className="h-4 w-4 text-amber-400" />
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-white">
                  {isMovingNow ? `${telemetry.heading}°` : '0°'}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  {isMovingNow ? 'bearing' : 'stationary'}
                </span>
              </div>
              <span className="mt-2 text-[11px] text-slate-400">
                {isMovingNow
                  ? `Pos: ${telemetry.latitude.toFixed(4)}, ${telemetry.longitude.toFixed(4)}`
                  : 'At Harsul T-Point / Current Stop'}
              </span>
            </div>
          </div>

          {/* Next Stop Indicator */}
          {nextStop && (
            <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/20 text-indigo-300 font-bold text-sm border border-indigo-500/30">
                  <MapPin className="h-5 w-5" />
                </div>
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-400">
                    Current / Nearest Stop on Corridor
                  </span>
                  <h3 className="text-sm font-bold text-white">{nextStop.stopName || nextStop.name}</h3>
                  <p className="text-xs text-slate-400">{nextStop.stopCode || 'HRSUL'}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300 border border-emerald-500/30">
                  <Clock className="h-3.5 w-3.5" />
                  {isMovingNow ? '~3 mins' : '0 km/h'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Map Column */}
        <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-slate-700 shadow-xl min-h-[450px] relative">
          <LiveFleetMap
            buses={[
              {
                busId: selectedBusId || 'driver-bus',
                busNumber: activeBus?.busNumber || 'CSB-101 (Harsul T-Point)',
                latitude: telemetry.latitude,
                longitude: telemetry.longitude,
                speed: telemetry.speed,
                heading: telemetry.heading,
                driverName: user?.name || 'Rajesh Patil',
                updatedAt: new Date().toISOString(),
                recordedAt: new Date().toISOString(),
                stale: false,
              },
            ]}
            stops={routeStops}
            selectedBusId={selectedBusId || 'driver-bus'}
            followSelectedBus={true}
            showRoutePath={true}
            onRoadGeometryLoaded={(pts) => {
              roadPointsRef.current = pts;
            }}
            onMapClick={handleMapClick}
            draftStopLocation={draftStop}
            center={[telemetry.latitude, telemetry.longitude]}
            zoom={14}
            className="h-full w-full"
          />
        </div>
      </div>
    </div>
  );
};

export default DriverConsolePage;
