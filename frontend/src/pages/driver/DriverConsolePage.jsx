import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { Bus, Gauge, MapPin, PlusCircle, LogOut, Clock, CheckCircle2, X, Crosshair, WifiOff, Compass } from 'lucide-react';
import apiClient from '../../api/client';
import useAuthStore from '../../store/useAuthStore';
import useTrackingStore from '../../store/useTrackingStore';
import LiveFleetMap from '../../components/map/LiveFleetMap';
import Badge from '../../components/common/Badge';
import DarkModeToggle from '../../components/common/DarkModeToggle';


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
  const [activeRoute, setActiveRoute] = useState(null);
  const [routeStops, setRouteStops] = useState([]);

  // Mark New Bus Stop on Map state
  const [isMarkingStop, setIsMarkingStop] = useState(false);
  const [draftStop, setDraftStop] = useState(null);
  const [newStopName, setNewStopName] = useState('');
  const [newStopCode, setNewStopCode] = useState('');
  const [savingStop, setSavingStop] = useState(false);
  const [stopSuccessMsg, setStopSuccessMsg] = useState('');

  // GPS State
  const [gpsAcquired, setGpsAcquired] = useState(false);
  const [gpsError, setGpsError] = useState(null);
  const [telemetry, setTelemetry] = useState({ 
    latitude: null, 
    longitude: null, 
    speed: 0, 
    heading: 0, 
    stopIndex: 0, 
    lastMovedAt: null 
  });

  const lastGpsPosRef = useRef(null);
  const lastGpsTimeRef = useRef(null);
  const latestTelemetryRef = useRef(telemetry);
  
  // To avoid adding these to the broadcast dependency array and triggering re-renders
  const latestStateRef = useRef({ selectedBusId, buses, activeRoute, user, updateBusLocation });

  useEffect(() => {
    latestTelemetryRef.current = telemetry;
  }, [telemetry]);

  useEffect(() => {
    latestStateRef.current = { selectedBusId, buses, activeRoute, user, updateBusLocation };
  }, [selectedBusId, buses, activeRoute, user, updateBusLocation]);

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

        if (finalBuses.length > 0) setSelectedBusId(finalBuses[0].id);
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
    
    let route = routes.find(r => r.id === bus.currentRouteId);
    if (!route) {
        // Fallback: match route number to bus number pattern or take the first sharing similarity
        route = routes.find(r => r.routeNumber === bus.busNumber) || routes[0];
    }
    setActiveRoute(route || null);
  }, [selectedBusId, buses, routes]);

  // Load route stops for the active route
  useEffect(() => {
    if (!activeRoute) {
      setRouteStops([]);
      return;
    }
    const loadStops = async () => {
      try {
        const res = await apiClient.get(`/routes/${activeRoute.id}/details`);
        const stops = res.data?.data?.stops || res.data?.stops || [];
        setRouteStops(stops);
      } catch (err) {
        console.warn('Could not load route stops:', err);
      }
    };
    loadStops();
  }, [activeRoute]);

  const doBroadcast = useCallback((lat, lng, speed, heading) => {
    const { selectedBusId, buses, activeRoute, user, updateBusLocation } = latestStateRef.current;
    if (!selectedBusId) return;
    const bus = buses.find((b) => b.id === selectedBusId);

    apiClient.post('/driver/location', {
      busId: selectedBusId,
      latitude: lat,
      longitude: lng,
      speed,
      bearing: heading,
      accuracy: 3.5,
    }).catch(() => {});

    updateBusLocation({
      busId: selectedBusId,
      busNumber: bus?.busNumber || 'Unknown',
      registrationNumber: bus?.registrationNumber,
      latitude: lat,
      longitude: lng,
      speed,
      heading,
      routeId: activeRoute?.id,
      routeNumber: activeRoute?.routeNumber,
      routeName: activeRoute?.routeName,
      driverName: user?.name || 'Driver',
      recordedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      stale: speed === 0,
    });
  }, []);

  // GPS Watch Logic
  useEffect(() => {
    let watchId = null;
    if ('geolocation' in navigator) {
      watchId = navigator.geolocation.watchPosition(
        (position) => {
          const now = Date.now();
          const { latitude, longitude } = position.coords;
          
          if (lastGpsPosRef.current) {
            const distKm = haversineKm(lastGpsPosRef.current.lat, lastGpsPosRef.current.lng, latitude, longitude);
            const timeSec = (now - lastGpsTimeRef.current) / 1000;
            const speedKmh = timeSec > 0 ? Math.round((distKm / timeSec) * 3600) : 0;
            const heading = distKm > 0.005 ? computeBearing(lastGpsPosRef.current.lat, lastGpsPosRef.current.lng, latitude, longitude) : latestTelemetryRef.current.heading;
            
            if (distKm > 0.01) { // moved > 10m
              const clampedSpeed = Math.min(speedKmh, 80);
              setTelemetry(prev => ({ ...prev, latitude, longitude, speed: clampedSpeed, heading, lastMovedAt: new Date().toLocaleTimeString() }));
              doBroadcast(latitude, longitude, clampedSpeed, heading);
            } else {
              setTelemetry(prev => ({ ...prev, latitude, longitude, speed: 0 }));
            }
          } else {
            // First GPS fix
            setTelemetry(prev => ({ ...prev, latitude, longitude, speed: 0 }));
            setGpsAcquired(true);
            setGpsError(null);
          }
          lastGpsPosRef.current = { lat: latitude, lng: longitude };
          lastGpsTimeRef.current = now;
        },
        (err) => {
          console.error("GPS error", err);
          setGpsError(err.message);
        },
        { enableHighAccuracy: true, maximumAge: 0, timeout: 10000 }
      );
    } else {
      setGpsError("Geolocation is not supported by this browser.");
    }
    
    return () => {
      if (watchId && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchId);
      }
    };
  }, [doBroadcast]);

  // Initial loading timeout (15s)
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!gpsAcquired) {
        setGpsError("GPS acquisition timed out. Proceeding with limited functionality.");
        setGpsAcquired(true);
      }
    }, 15000);
    return () => clearTimeout(timer);
  }, [gpsAcquired]);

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

  // Compute closest stop dynamically
  let nextStop = routeStops[0];
  if (routeStops.length > 0 && telemetry.latitude && telemetry.longitude) {
    let minD = Infinity;
    routeStops.forEach((s) => {
      const d = haversineKm(telemetry.latitude, telemetry.longitude, s.latitude, s.longitude);
      if (d < minD) {
        minD = d;
        nextStop = s;
      }
    });
  }

  const activeBus = buses.find((b) => b.id === selectedBusId);
  const isMovingNow = telemetry.speed > 0;

  if (!gpsAcquired) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 text-slate-100">
        <div className="bg-slate-800/90 border border-slate-700 p-8 rounded-2xl flex flex-col items-center gap-4 max-w-sm w-full text-center shadow-xl">
          <Crosshair className="h-10 w-10 text-amber-500 animate-pulse" />
          <h2 className="text-lg font-bold">Acquiring your GPS location...</h2>
          <p className="text-xs text-slate-400">Please ensure location services are enabled on your device.</p>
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
            <p className="text-[11px] text-slate-400 hidden sm:block">
              {telemetry.latitude ? `Lat: ${telemetry.latitude.toFixed(4)}, Lng: ${telemetry.longitude.toFixed(4)}` : 'Location unknown'}
            </p>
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
            className="rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hidden sm:block"
          >
            Passenger Map
          </NavLink>

          {/* Dark Mode Toggle */}
          <DarkModeToggle variant="dark" />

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
        <div className="lg:col-span-4 flex flex-col gap-4">
          
          {gpsError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 flex items-start gap-2 text-rose-400 text-xs">
              <WifiOff className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{gpsError}</span>
            </div>
          )}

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
                disabled={!draftStop || savingStop}
                className="w-full rounded-xl bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white font-bold py-2.5 text-xs shadow-md transition-all"
              >
                {savingStop ? 'Saving Stop...' : 'Save Bus Stop at Marked Location'}
              </button>
            </form>
          )}

          {/* Assignment Card */}
          <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Bus className="h-4 w-4 text-amber-400" />
                Shift Vehicle
              </h2>
              <Badge variant={isMovingNow ? 'success' : 'warning'} size="sm" dot>
                {isMovingNow ? `MOVING (${telemetry.speed} KM/H)` : 'STATIONARY'}
              </Badge>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-400 mb-1">Assigned Bus</label>
              <select
                value={selectedBusId}
                onChange={(e) => setSelectedBusId(e.target.value)}
                className="w-full rounded-xl bg-slate-900 border border-slate-700 px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-amber-500"
              >
                {buses.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.busNumber} {b.registrationNumber ? `(${b.registrationNumber})` : ''}
                  </option>
                ))}
              </select>
            </div>

            {/* Auto-detected route info */}
            <div className="rounded-lg bg-slate-900/50 p-3 border border-slate-700/50 flex flex-col gap-1">
              <span className="text-[10px] uppercase text-slate-500 font-bold">Auto-Linked Route</span>
              {activeRoute ? (
                <span className="text-xs font-semibold text-amber-300">
                  Route {activeRoute.routeNumber}: {activeRoute.routeName}
                </span>
              ) : (
                <span className="text-xs text-slate-400 italic">No route assigned to this bus</span>
              )}
            </div>
          </div>

          {/* Speed Gauge */}
          <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-slate-400 text-xs">
              <span>Current Speed</span>
              <Gauge className="h-4 w-4 text-sky-400" />
            </div>
            <div className="mt-3 flex items-baseline gap-1.5">
              <span className="text-5xl font-extrabold text-white">{telemetry.speed}</span>
              <span className="text-sm font-semibold text-slate-400">km/h</span>
            </div>
            <span className="mt-2 text-[11px] text-slate-400">
              {isMovingNow
                ? `Updated at ${telemetry.lastMovedAt}`
                : 'Stationary (0 km/h)'}
            </span>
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
                    Nearest Stop on Corridor
                  </span>
                  <h3 className="text-sm font-bold text-white">{nextStop.stopName || nextStop.name}</h3>
                  <p className="text-xs text-slate-400">{nextStop.stopCode || 'N/A'}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300 border border-emerald-500/30">
                  <Clock className="h-3.5 w-3.5" />
                  {isMovingNow ? 'En Route' : '0 km/h'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Map Column */}
        <div className="lg:col-span-8 rounded-2xl overflow-hidden border border-slate-700 shadow-xl min-h-[450px] relative">
          <LiveFleetMap
            buses={[
              {
                busId: selectedBusId || 'driver-bus',
                busNumber: activeBus?.busNumber || 'Unknown',
                latitude: telemetry.latitude,
                longitude: telemetry.longitude,
                speed: telemetry.speed,
                heading: telemetry.heading,
                driverName: user?.name || 'Driver',
                updatedAt: new Date().toISOString(),
                recordedAt: new Date().toISOString(),
                stale: telemetry.speed === 0,
              },
            ].filter(b => b.latitude && b.longitude)}
            stops={routeStops}
            selectedBusId={selectedBusId || 'driver-bus'}
            followSelectedBus={true}
            showRoutePath={true}
            onMapClick={handleMapClick}
            draftStopLocation={draftStop}
            center={telemetry.latitude ? [telemetry.latitude, telemetry.longitude] : undefined}
            zoom={15}
            className="h-full w-full"
          />
        </div>
      </div>
    </div>
  );
};

export default DriverConsolePage;
