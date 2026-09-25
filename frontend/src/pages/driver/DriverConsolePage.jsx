import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import {
  Bus,
  Navigation,
  Gauge,
  Compass,
  Play,
  Square,
  MapPin,
  PlusCircle,
  LogOut,
  Clock,
  CheckCircle2,
  X,
} from 'lucide-react';
import apiClient from '../../api/client';
import useAuthStore from '../../store/useAuthStore';
import useTrackingStore from '../../store/useTrackingStore';
import LiveFleetMap from '../../components/map/LiveFleetMap';
import Badge from '../../components/common/Badge';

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
  const [isStreaming, setIsStreaming] = useState(false);

  // Mark New Bus Stop on Map state
  const [isMarkingStop, setIsMarkingStop] = useState(false);
  const [draftStop, setDraftStop] = useState(null);
  const [newStopName, setNewStopName] = useState('');
  const [newStopCode, setNewStopCode] = useState('');
  const [savingStop, setSavingStop] = useState(false);
  const [stopSuccessMsg, setStopSuccessMsg] = useState('');

  // Telemetry state (Speed is strictly 0 when stationary!)
  const [telemetry, setTelemetry] = useState({
    latitude: 19.8762,
    longitude: 75.3433,
    speed: 0,
    heading: 0,
    stopIndex: 0,
  });
  const [statusMessage, setStatusMessage] = useState('Vehicle Stationary (0 km/h) — Ready to start shift');

  const streamIntervalRef = useRef(null);
  const roadPointsRef = useRef([]);
  const roadCursorRef = useRef(0);

  useEffect(() => {
    const loadDriverContext = async () => {
      try {
        const [busesRes, routesRes] = await Promise.all([
          apiClient.get('/buses/active'),
          apiClient.get('/routes/active'),
        ]);
        const rawBuses = busesRes.data?.content || busesRes.data?.data || busesRes.data || [];
        const cleanBuses = rawBuses.filter(
          (b) => b.busNumber && !b.busNumber.startsWith('B-17') && !b.busNumber.includes('TEST')
        );
        const routeList = routesRes.data?.data || routesRes.data || [];

        setBuses(cleanBuses.length > 0 ? cleanBuses : rawBuses);
        setRoutes(routeList);

        if (cleanBuses.length > 0) setSelectedBusId(cleanBuses[0].id);
        else if (rawBuses.length > 0) setSelectedBusId(rawBuses[0].id);

        if (routeList.length > 0) setSelectedRouteId(routeList[0].id);
      } catch (err) {
        console.error('Failed to load driver console context:', err);
      }
    };
    loadDriverContext();
  }, []);

  useEffect(() => {
    if (!selectedRouteId) return;
    const loadStops = async () => {
      try {
        const res = await apiClient.get(`/routes/${selectedRouteId}/details`);
        const stops = res.data?.data?.stops || res.data?.stops || [];
        setRouteStops(stops);
        roadCursorRef.current = 0;
        if (stops.length > 0 && !isStreaming) {
          setTelemetry({
            latitude: stops[0].latitude || 19.8762,
            longitude: stops[0].longitude || 75.3433,
            speed: 0,
            heading: 0,
            stopIndex: 0,
          });
        }
      } catch (err) {
        console.warn('Could not load route stops:', err);
      }
    };
    loadStops();
  }, [selectedRouteId]);

  const broadcastPing = async (lat, lng, speed, heading) => {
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
      busNumber: activeBus?.busNumber || 'CSB-101',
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
      stale: false,
    });
  };

  // Build dense interpolated street path if OSRM points aren't loaded yet
  const getDensePath = () => {
    if (roadPointsRef.current && roadPointsRef.current.length > 2) {
      return roadPointsRef.current;
    }
    if (routeStops.length > 1) {
      const pts = [];
      for (let i = 0; i < routeStops.length - 1; i++) {
        const a = routeStops[i];
        const b = routeStops[i + 1];
        for (let s = 0; s < 12; s++) {
          const t = s / 12;
          pts.push([
            a.latitude + (b.latitude - a.latitude) * t,
            a.longitude + (b.longitude - a.longitude) * t,
          ]);
        }
      }
      const last = routeStops[routeStops.length - 1];
      pts.push([last.latitude, last.longitude]);
      return pts;
    }
    return [[19.8762, 75.3433]];
  };

  const handleStartStreaming = () => {
    if (!selectedBusId) return;
    setIsStreaming(true);
    setStatusMessage('Driving on Route — Live Street GPS Active');

    streamIntervalRef.current = setInterval(() => {
      const path = getDensePath();
      if (path.length < 2) return;

      const currIdx = roadCursorRef.current % path.length;
      const nextIdx = (roadCursorRef.current + 1) % path.length;
      roadCursorRef.current = nextIdx;

      const [prevLat, prevLng] = path[currIdx];
      const [nextLat, nextLng] = path[nextIdx];

      const distKm = haversineKm(prevLat, prevLng, nextLat, nextLng);
      const hasMoved = distKm > 0.0001;
      const heading = hasMoved ? Math.round(computeBearing(prevLat, prevLng, nextLat, nextLng)) : 0;
      const speed = hasMoved ? Math.min(45, Math.max(26, Math.round(distKm * 1800))) : 0;

      // Find nearest upcoming stop index
      let closestStopIdx = 0;
      let minStopDist = Infinity;
      routeStops.forEach((st, idx) => {
        const d = haversineKm(nextLat, nextLng, st.latitude, st.longitude);
        if (d < minStopDist) {
          minStopDist = d;
          closestStopIdx = idx;
        }
      });

      setTelemetry({
        latitude: nextLat,
        longitude: nextLng,
        speed,
        heading,
        stopIndex: closestStopIdx,
      });

      broadcastPing(nextLat, nextLng, speed, heading);
    }, 1000);
  };

  const handleStopStreaming = async () => {
    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }
    setIsStreaming(false);
    setStatusMessage('Trip Paused — Vehicle Stationary (0 km/h)');
    setTelemetry((prev) => ({ ...prev, speed: 0, heading: 0 }));
    await broadcastPing(telemetry.latitude, telemetry.longitude, 0, 0);
  };

  useEffect(() => {
    return () => {
      if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
    };
  }, []);

  // Handle clicking on map to mark a new bus stop
  const handleMapClick = ({ latitude, longitude }) => {
    if (!isMarkingStop) return;
    setDraftStop({ latitude, longitude });
    if (!newStopCode) {
      setNewStopCode(`STP-${Math.floor(100 + Math.random() * 900)}`);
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
    await handleStopStreaming();
    await logout();
    navigate('/login');
  };

  const activeBus = buses.find((b) => b.id === selectedBusId);
  const nextStop = routeStops[telemetry.stopIndex] || routeStops[0];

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
                Driver Cockpit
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
          {/* Interactive Map Stop Marker Card (when active) */}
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

              <p className="text-[11px] text-slate-300">
                Click any exact point on the map on the right to drop a pin and capture its GPS coordinates.
              </p>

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
                  placeholder="Stop Name (e.g. Seven Hills)"
                  className="rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-white placeholder:text-slate-500 focus:border-rose-400 focus:outline-none"
                />
                <input
                  type="text"
                  value={newStopCode}
                  onChange={(e) => setNewStopCode(e.target.value)}
                  placeholder="Code (e.g. SHC-01)"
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

          {/* Assignment Card */}
          <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Bus className="h-4 w-4 text-amber-400" />
                Shift Vehicle &amp; Route Assignment
              </h2>
              <Badge variant={isStreaming ? 'success' : 'warning'} size="sm" dot>
                {isStreaming ? 'MOVING ON ROAD' : 'STATIONARY (0 KM/H)'}
              </Badge>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">Assigned Bus</label>
                <select
                  value={selectedBusId}
                  disabled={isStreaming}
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
                <label className="block text-[11px] font-semibold text-slate-400 mb-1">Assigned Route</label>
                <select
                  value={selectedRouteId}
                  disabled={isStreaming}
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

            {/* Start / Stop Trip Action */}
            <div className="pt-2">
              {!isStreaming ? (
                <button
                  type="button"
                  onClick={handleStartStreaming}
                  className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold py-3.5 px-4 text-sm shadow-lg shadow-emerald-500/20 transition-all active:scale-[0.99]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>Start Driving &amp; Move Bus Along Route</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopStreaming}
                  className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold py-3.5 px-4 text-sm shadow-lg shadow-rose-500/20 transition-all active:scale-[0.99]"
                >
                  <Square className="h-4 w-4 fill-current" />
                  <span>Stop Driving (Set Stationary 0 km/h)</span>
                </button>
              )}
            </div>
          </div>

          {/* Live Telemetry Gauges — Only shows speed > 0 when bus coordinates are actively moving */}
          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Current Speed</span>
                <Gauge className="h-4 w-4 text-sky-400" />
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-white">
                  {isStreaming ? telemetry.speed : 0}
                </span>
                <span className="text-xs font-semibold text-slate-400">km/h</span>
              </div>
              <span className="mt-2 text-[11px] text-slate-400">
                {isStreaming && telemetry.speed > 0
                  ? `Moving (${telemetry.latitude.toFixed(4)}, ${telemetry.longitude.toFixed(4)})`
                  : 'Stationary (Not Moving)'}
              </span>
            </div>

            <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Compass Heading</span>
                <Navigation className="h-4 w-4 text-amber-400" />
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-white">
                  {isStreaming ? `${telemetry.heading}°` : '—'}
                </span>
                <span className="text-xs font-semibold text-slate-400">
                  {isStreaming ? 'bearing' : 'parked'}
                </span>
              </div>
              <span className="mt-2 text-[11px] text-slate-400">
                {isStreaming ? 'Following Street Corridor' : 'Start trip to calculate heading'}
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
                    Current / Next Stop on Route
                  </span>
                  <h3 className="text-sm font-bold text-white">{nextStop.stopName || nextStop.name}</h3>
                  <p className="text-xs text-slate-400">{nextStop.stopCode || 'Corridor Station'}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300 border border-emerald-500/30">
                  <Clock className="h-3.5 w-3.5" />
                  {isStreaming ? '~2 mins' : 'Stationary'}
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
                busNumber: activeBus?.busNumber || 'CSB-101',
                latitude: telemetry.latitude,
                longitude: telemetry.longitude,
                speed: isStreaming ? telemetry.speed : 0,
                heading: isStreaming ? telemetry.heading : 0,
                driverName: user?.name || 'Driver',
                updatedAt: isStreaming ? new Date().toISOString() : null,
                recordedAt: isStreaming ? new Date().toISOString() : null,
                stale: !isStreaming,
              },
            ]}
            stops={routeStops}
            selectedBusId={selectedBusId || 'driver-bus'}
            followSelectedBus={isStreaming}
            showRoutePath={true}
            onRoadGeometryLoaded={(pts) => {
              roadPointsRef.current = pts;
            }}
            onMapClick={isMarkingStop ? handleMapClick : null}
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
