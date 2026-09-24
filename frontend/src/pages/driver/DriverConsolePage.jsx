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
  AlertTriangle,
  Radio,
  LogOut,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import apiClient from '../../api/client';
import useAuthStore from '../../store/useAuthStore';
import useTrackingStore from '../../store/useTrackingStore';
import LiveFleetMap from '../../components/map/LiveFleetMap';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';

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
  const [telemetry, setTelemetry] = useState({
    latitude: 19.8762,
    longitude: 75.3433,
    speed: 0,
    heading: 0,
    stopIndex: 0,
  });
  const [statusMessage, setStatusMessage] = useState('Standby — Ready to start shift');
  const streamIntervalRef = useRef(null);

  useEffect(() => {
    const loadDriverContext = async () => {
      try {
        const [busesRes, routesRes] = await Promise.all([
          apiClient.get('/buses/active'),
          apiClient.get('/routes/active'),
        ]);
        const busList = busesRes.data?.content || busesRes.data || [];
        const routeList = routesRes.data || [];
        setBuses(busList);
        setRoutes(routeList);

        if (busList.length > 0) setSelectedBusId(busList[0].id);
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
        const stops = res.data?.stops || [];
        setRouteStops(stops);
        if (stops.length > 0 && !isStreaming) {
          setTelemetry((prev) => ({
            ...prev,
            latitude: stops[0].latitude || 19.8762,
            longitude: stops[0].longitude || 75.3433,
            speed: 0,
            heading: 0,
            stopIndex: 0,
          }));
        }
      } catch (err) {
        console.warn('Could not load route stops:', err);
      }
    };
    loadStops();
  }, [selectedRouteId, isStreaming]);

  const computeBearing = (lat1, lon1, lat2, lon2) => {
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const rLat1 = (lat1 * Math.PI) / 180;
    const rLat2 = (lat2 * Math.PI) / 180;
    const y = Math.sin(dLon) * Math.cos(rLat2);
    const x = Math.cos(rLat1) * Math.sin(rLat2) - Math.sin(rLat1) * Math.cos(rLat2) * Math.cos(dLon);
    return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
  };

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
        accuracy: 4.5,
      });
    } catch (e) {
      // Fallback local store update
    }

    updateBusLocation({
      busId: selectedBusId,
      busNumber: activeBus?.busNumber || 'MH-20-BL-1001',
      registrationNumber: activeBus?.registrationNumber,
      latitude: lat,
      longitude: lng,
      speed,
      heading,
      routeId: selectedRouteId,
      routeNumber: activeRoute?.routeNumber,
      routeName: activeRoute?.routeName,
      driverName: user?.name || 'Active Driver',
      recordedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      stale: false,
    });
  };

  const handleStartStreaming = () => {
    if (!selectedBusId) return;
    setIsStreaming(true);
    setStatusMessage('Broadcasting Live GPS Telemetry (3s interval)');

    let step = 0;
    streamIntervalRef.current = setInterval(() => {
      setTelemetry((prev) => {
        if (routeStops.length > 1) {
          const currentIdx = step % routeStops.length;
          const nextIdx = (step + 1) % routeStops.length;
          const fromStop = routeStops[currentIdx];
          const toStop = routeStops[nextIdx];

          const progress = (step % 4) / 4;
          const lat = fromStop.latitude + (toStop.latitude - fromStop.latitude) * progress;
          const lng = fromStop.longitude + (toStop.longitude - fromStop.longitude) * progress;
          const heading = Math.round(computeBearing(fromStop.latitude, fromStop.longitude, toStop.latitude, toStop.longitude));
          const speed = Math.round(28 + (step % 7) * 2.5);

          step += 1;
          broadcastPing(lat, lng, speed, heading);

          return {
            latitude: lat,
            longitude: lng,
            speed,
            heading,
            stopIndex: nextIdx,
          };
        } else {
          const lat = prev.latitude + 0.0004;
          const lng = prev.longitude + 0.0004;
          const speed = 32;
          const heading = 45;
          broadcastPing(lat, lng, speed, heading);
          return { ...prev, latitude: lat, longitude: lng, speed, heading };
        }
      });
    }, 3000);
  };

  const handleStopStreaming = async () => {
    if (streamIntervalRef.current) {
      clearInterval(streamIntervalRef.current);
      streamIntervalRef.current = null;
    }
    setIsStreaming(false);
    setStatusMessage('Trip Paused — Bus Stationary (0 km/h)');
    setTelemetry((prev) => ({ ...prev, speed: 0 }));
    await broadcastPing(telemetry.latitude, telemetry.longitude, 0, telemetry.heading);
  };

  useEffect(() => {
    return () => {
      if (streamIntervalRef.current) clearInterval(streamIntervalRef.current);
    };
  }, []);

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

        <div className="flex items-center gap-3">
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

      {/* Main Driver Cockpit Grid */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 p-4 sm:p-6 max-w-7xl w-full mx-auto">
        {/* Left Control Column */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          {/* Assignment Card */}
          <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-5 shadow-lg space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Bus className="h-4 w-4 text-amber-400" />
                Shift Vehicle &amp; Route Assignment
              </h2>
              <Badge variant={isStreaming ? 'success' : 'warning'} size="sm" dot>
                {isStreaming ? 'LIVE BROADCAST' : 'STANDBY'}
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
                  <span>Start Live Trip &amp; Broadcast GPS</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleStopStreaming}
                  className="w-full flex items-center justify-center gap-2.5 rounded-xl bg-rose-500 hover:bg-rose-600 text-white font-bold py-3.5 px-4 text-sm shadow-lg shadow-rose-500/20 transition-all active:scale-[0.99]"
                >
                  <Square className="h-4 w-4 fill-current" />
                  <span>End Trip &amp; Stop GPS Stream</span>
                </button>
              )}
            </div>
          </div>

          {/* Live Telemetry Gauges */}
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
                {telemetry.speed > 0 ? 'Moving on corridor' : 'Vehicle stationary'}
              </span>
            </div>

            <div className="rounded-2xl bg-slate-800/90 border border-slate-700 p-4 flex flex-col justify-between">
              <div className="flex items-center justify-between text-slate-400 text-xs">
                <span>Compass Heading</span>
                <Navigation className="h-4 w-4 text-amber-400" />
              </div>
              <div className="mt-3 flex items-baseline gap-1.5">
                <span className="text-3xl font-extrabold text-white">{telemetry.heading}&deg;</span>
                <span className="text-xs font-semibold text-slate-400">bearing</span>
              </div>
              <span className="mt-2 text-[11px] text-slate-400">
                {isStreaming ? 'GPS Locked' : 'Awaiting movement'}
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
                    Next Upcoming Stop
                  </span>
                  <h3 className="text-sm font-bold text-white">{nextStop.stopName || nextStop.name}</h3>
                  <p className="text-xs text-slate-400">{nextStop.stopCode || 'Corridor Station'}</p>
                </div>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/20 px-2.5 py-1 text-xs font-bold text-emerald-300 border border-emerald-500/30">
                  <Clock className="h-3.5 w-3.5" />
                  {isStreaming ? '~3 mins' : 'Paused'}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Map Column */}
        <div className="lg:col-span-7 rounded-2xl overflow-hidden border border-slate-700 shadow-xl min-h-[420px] relative">
          <LiveFleetMap
            buses={[
              {
                busId: selectedBusId || 'driver-bus',
                busNumber: activeBus?.busNumber || 'MH-20-BL-1001',
                latitude: telemetry.latitude,
                longitude: telemetry.longitude,
                speed: telemetry.speed,
                heading: telemetry.heading,
                driverName: user?.name || 'Driver',
                updatedAt: isStreaming ? new Date().toISOString() : null,
                recordedAt: isStreaming ? new Date().toISOString() : null,
              },
            ]}
            stops={routeStops}
            selectedBusId={selectedBusId || 'driver-bus'}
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
