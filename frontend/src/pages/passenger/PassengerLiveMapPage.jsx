import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Bus, Navigation, Clock, MapPin, Locate, ArrowRight, ShieldCheck, Compass, Sparkles, AlertCircle } from 'lucide-react';
import apiClient from '../../api/client';
import useTrackingStore from '../../store/useTrackingStore';
import LiveFleetMap from '../../components/map/LiveFleetMap';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export const PassengerLiveMapPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const routeParam = searchParams.get('routeId');
  const navigate = useNavigate();

  const { buses, isConnected, updateBatchBusLocations } = useTrackingStore();
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState(routeParam || '');
  const [routeStops, setRouteStops] = useState([]);
  const [allStops, setAllStops] = useState([]);
  const [etas, setEtas] = useState([]);
  const [userLocation, setUserLocation] = useState(null); // [lat, lng]
  const [locating, setLocating] = useState(false);
  const [selectedBusId, setSelectedBusId] = useState(null);
  const [selectedStop, setSelectedStop] = useState(null);
  const [loading, setLoading] = useState(true);
  const [nearestStop, setNearestStop] = useState(null);
  const watchIdRef = useRef(null);

  // 1. Initial Load: Fetch active routes, all stops, and live fleet telemetry
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const [routesRes, fleetRes, stopsRes] = await Promise.all([
          apiClient.get('/routes/active'),
          apiClient.get('/tracking/fleet').catch(() => apiClient.get('/buses/active')),
          apiClient.get('/stops/nearby', { params: { latitude: 19.8762, longitude: 75.3433, radiusKm: 15.0 } }).catch(() => ({ data: [] })),
        ]);

        const routeData = routesRes.data || [];
        setRoutes(routeData);
        setAllStops(stopsRes.data || []);

        const fleetData = fleetRes.data?.content || fleetRes.data || [];
        if (Array.isArray(fleetData)) {
          // Normalize telemetry data format
          const formatted = fleetData
            .filter((b) => b.latitude || b.currentLatitude)
            .map((b) => ({
              busId: b.busId || b.id,
              busNumber: b.busNumber,
              registrationNumber: b.registrationNumber,
              latitude: b.latitude || b.currentLatitude,
              longitude: b.longitude || b.currentLongitude,
              speed: b.speed !== undefined ? b.speed : b.currentSpeed || 0,
              heading: b.bearing !== undefined ? b.bearing : b.currentBearing || 0,
              routeId: b.routeId,
              routeNumber: b.routeNumber,
              routeName: b.routeName,
              driverName: b.driverName,
              updatedAt: b.updatedAt || b.lastLocationUpdate || new Date().toISOString(),
            }));
          updateBatchBusLocations(formatted);
        }

        // Set default selected route
        if (routeParam) {
          setSelectedRouteId(routeParam);
        } else if (routeData.length > 0) {
          setSelectedRouteId(routeData[0].id);
        }
      } catch (err) {
        console.error('Failed to load initial transit data', err);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, [routeParam]);

  // 2. Continuous User Geolocation Tracking
  useEffect(() => {
    if ('geolocation' in navigator) {
      setLocating(true);
      // First quick position
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = [pos.coords.latitude, pos.coords.longitude];
          setUserLocation(coords);
          setLocating(false);
        },
        (err) => {
          console.warn('Geolocation access fallback to city center', err.message);
          // Graceful fallback to transit hub center
          setUserLocation([19.8762, 75.3433]);
          setLocating(false);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 }
      );

      // Continuous watcher
      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        },
        null,
        { enableHighAccuracy: true, maximumAge: 10000 }
      );
    } else {
      // Default to transit hub
      setUserLocation([19.8762, 75.3433]);
    }

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // 3. When Selected Route changes, fetch ordered stops and predictive ETAs
  useEffect(() => {
    if (!selectedRouteId) return;

    const fetchRouteDetails = async () => {
      try {
        const [detailRes, etaRes] = await Promise.all([
          apiClient.get(`/routes/${selectedRouteId}/details`),
          apiClient.get(`/eta/route/${selectedRouteId}`).catch(() => ({ data: [] })),
        ]);

        const stops = detailRes.data?.stops || [];
        setRouteStops(stops);
        setEtas(etaRes.data || []);
      } catch (err) {
        console.warn('Failed to load route details and stops', err);
      }
    };

    fetchRouteDetails();
    const interval = setInterval(fetchRouteDetails, 10000);
    return () => clearInterval(interval);
  }, [selectedRouteId]);

  // 4. Calculate Nearest Stop to User
  useEffect(() => {
    if (!userLocation) return;
    const candidates = routeStops.length > 0 ? routeStops : allStops;
    if (!candidates || candidates.length === 0) return;

    let closest = null;
    let minDistance = Infinity;

    candidates.forEach((stop) => {
      if (stop.latitude && stop.longitude) {
        const dLat = (stop.latitude - userLocation[0]) * 111;
        const dLon = (stop.longitude - userLocation[1]) * 111 * Math.cos(userLocation[0] * (Math.PI / 180));
        const dist = Math.sqrt(dLat * dLat + dLon * dLon);
        if (dist < minDistance) {
          minDistance = dist;
          closest = { ...stop, distanceKm: dist.toFixed(2) };
        }
      }
    });

    setNearestStop(closest);
  }, [userLocation, routeStops, allStops]);

  // Manual Trigger to re-center on user
  const handleLocateMe = () => {
    if ('geolocation' in navigator) {
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation([pos.coords.latitude, pos.coords.longitude]);
          setLocating(false);
        },
        (err) => {
          alert('Could not retrieve GPS position. Defaulting to transit center.');
          setUserLocation([19.8762, 75.3433]);
          setLocating(false);
        },
        { enableHighAccuracy: true }
      );
    }
  };

  const busList = Object.values(buses);
  const currentRoute = routes.find((r) => r.id === selectedRouteId);
  const displayedStops = routeStops.length > 0 ? routeStops : allStops;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)]">
      {/* Top Transit Control & Route Switcher Bar */}
      <div className="bg-white border-b border-slate-200 px-4 py-2.5 sm:px-6 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-sm z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 relative">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">Live Network</span>
          </div>

          {/* Route Selector Dropdown */}
          <div className="relative">
            <select
              value={selectedRouteId}
              onChange={(e) => {
                setSelectedRouteId(e.target.value);
                setSearchParams({ routeId: e.target.value });
              }}
              className="rounded-xl border border-slate-300 bg-slate-50 py-1.5 pl-3 pr-8 text-xs font-semibold text-slate-800 shadow-sm focus:border-transit-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-transit-500/20"
            >
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  Route {r.routeNumber} — {r.source} → {r.destination}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Telemetry Stats & Nearest Stop Indicator */}
        <div className="flex items-center gap-2">
          {userLocation && (
            <Badge variant="primary" size="sm">
              <MapPin className="h-3 w-3 inline mr-1 text-blue-600" />
              GPS Active ({userLocation[0].toFixed(3)}, {userLocation[1].toFixed(3)})
            </Badge>
          )}

          {nearestStop && (
            <div className="hidden md:flex items-center gap-1.5 bg-indigo-50 border border-indigo-200 text-indigo-800 rounded-lg px-2.5 py-1 text-xs">
              <MapPin className="h-3 w-3 text-indigo-600 shrink-0" />
              <span>Nearest Stop: <strong>{nearestStop.stopName || nearestStop.name}</strong> ({nearestStop.distanceKm} km away)</span>
            </div>
          )}

          <Button
            size="sm"
            variant="outline"
            onClick={handleLocateMe}
            isLoading={locating}
            className="rounded-xl text-xs h-8"
            leftIcon={<Compass className="h-3.5 w-3.5 text-blue-600" />}
          >
            Locate Me
          </Button>
        </div>
      </div>

      {/* Main Map & Interactive Journey Panel */}
      <div className="relative flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left Side: Route Stops & Live Timeline Drawer */}
        <div className="w-full md:w-80 lg:w-96 bg-white border-r border-slate-200 flex flex-col shrink-0 z-10 shadow-lg md:shadow-none order-2 md:order-1 h-64 md:h-full overflow-y-auto">
          <div className="p-4 border-b border-slate-100 bg-slate-50/70 sticky top-0 backdrop-blur z-10 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <Navigation className="h-4 w-4 text-transit-600" />
                {currentRoute ? `Route ${currentRoute.routeNumber}` : 'Transit Corridors'}
              </h2>
              <p className="text-xs text-slate-500 truncate">
                {currentRoute ? `${currentRoute.source} → ${currentRoute.destination}` : 'Select a route to track'}
              </p>
            </div>
            <Badge variant="info" size="sm">
              {displayedStops.length} Stops
            </Badge>
          </div>

          {/* Stops List with Sequence and ETAs */}
          <div className="divide-y divide-slate-100 p-2">
            {displayedStops.map((stop, idx) => {
              const seq = stop.sequenceNumber || stop.sequence || idx + 1;
              const isSelected = selectedStop?.id === stop.id;

              return (
                <div
                  key={stop.id || idx}
                  onClick={() => setSelectedStop(stop)}
                  className={`p-3 rounded-xl cursor-pointer transition-all ${
                    isSelected ? 'bg-indigo-50 border border-indigo-200' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white text-xs font-bold shadow-sm">
                      {seq}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <h3 className="text-xs font-bold text-slate-800 truncate">
                          {stop.stopName || stop.name}
                        </h3>
                        <span className="text-[10px] font-mono text-slate-400">
                          {stop.stopCode || `STP-${seq}`}
                        </span>
                      </div>
                      {stop.address && <p className="text-[11px] text-slate-500 truncate">{stop.address}</p>}
                      <div className="mt-1 flex items-center gap-2 text-[10px] text-slate-600">
                        {stop.distanceFromStartKm !== undefined && (
                          <span>{stop.distanceFromStartKm} km from start</span>
                        )}
                        {stop.estimatedTimeFromStartMin !== undefined && (
                          <span>• ~{stop.estimatedTimeFromStartMin} mins</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Side: Interactive Leaflet Map with User Pin, Bus Stops & Live Buses */}
        <div className="flex-1 relative order-1 md:order-2 h-full">
          {loading ? (
            <div className="flex h-full w-full items-center justify-center bg-slate-50">
              <LoadingSpinner size="lg" message="Loading live GPS telemetry, stops & buses..." />
            </div>
          ) : (
            <LiveFleetMap
              buses={busList}
              stops={displayedStops}
              userLocation={userLocation}
              selectedBusId={selectedBusId}
              selectedStopId={selectedStop?.id}
              onSelectBus={(id) => setSelectedBusId(id)}
              onSelectStop={(stop) => setSelectedStop(stop)}
              onLocateMe={handleLocateMe}
              center={userLocation || [19.8762, 75.3433]}
              zoom={14}
              className="h-full w-full"
            />
          )}
        </div>
      </div>
    </div>
  );
};

export default PassengerLiveMapPage;
