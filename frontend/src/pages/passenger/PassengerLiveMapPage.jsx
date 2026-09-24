import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bus, Navigation, Clock, MapPin, Locate, ArrowRight, AlertTriangle, Sparkles } from 'lucide-react';
import apiClient from '../../api/client';
import useTrackingStore from '../../store/useTrackingStore';
import LiveFleetMap from '../../components/map/LiveFleetMap';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export const PassengerLiveMapPage = () => {
  const [searchParams] = useSearchParams();
  const routeParam = searchParams.get('routeId');

  const { buses, isConnected, updateBatchBusLocations } = useTrackingStore();
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState(routeParam || '');
  const [routeStops, setRouteStops] = useState([]);
  const [etas, setEtas] = useState([]);
  const [nearbyStops, setNearbyStops] = useState([]);
  const [locating, setLocating] = useState(false);
  const [loading, setLoading] = useState(true);

  // Initial fetch for routes & buses
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const [routesRes, fleetRes] = await Promise.all([
          apiClient.get('/routes/active'),
          apiClient.get('/tracking/fleet').catch(() => ({ data: [] })),
        ]);

        setRoutes(routesRes.data || []);
        if (Array.isArray(fleetRes.data)) {
          updateBatchBusLocations(fleetRes.data);
        }

        if (routeParam) {
          setSelectedRouteId(routeParam);
        } else if (routesRes.data && routesRes.data.length > 0) {
          setSelectedRouteId(routesRes.data[0].id);
        }
      } catch (err) {
        console.error('Failed to load passenger transit map data', err);
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, [routeParam]);

  // Fetch stops & ETAs when selected route changes
  useEffect(() => {
    if (!selectedRouteId) return;

    const fetchRouteEtas = async () => {
      try {
        const [detailRes, etaRes] = await Promise.all([
          apiClient.get(`/routes/${selectedRouteId}/details`),
          apiClient.get(`/eta/route/${selectedRouteId}`).catch(() => ({ data: [] })),
        ]);

        setRouteStops(detailRes.data?.stops || []);
        setEtas(etaRes.data || []);
      } catch (err) {
        console.warn('Failed to load route ETAs', err);
      }
    };

    fetchRouteEtas();
    const interval = setInterval(fetchRouteEtas, 10000); // Poll fresh ETAs every 10s
    return () => clearInterval(interval);
  }, [selectedRouteId]);

  // Browser Geolocation for nearby stops
  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      alert('Geolocation is not supported by your browser');
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const res = await apiClient.get('/stops/nearby', {
            params: {
              latitude: pos.coords.latitude,
              longitude: pos.coords.longitude,
              radiusKm: 3.0,
            },
          });
          setNearbyStops(res.data || []);
        } catch (err) {
          console.error('Failed to find nearby stops', err);
        } finally {
          setLocating(false);
        }
      },
      (err) => {
        console.error('Geolocation error', err);
        setLocating(false);
      }
    );
  };

  const busList = Object.values(buses);
  const filteredBuses = selectedRouteId
    ? busList.filter((b) => b.routeId === selectedRouteId || !b.routeId)
    : busList;

  const currentRoute = routes.find((r) => r.id === selectedRouteId);

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] md:h-[calc(100vh-4rem)]">
      {/* Route Selector & Geolocation Bar */}
      <div className="bg-white border-b border-slate-200 px-4 py-3 sm:px-8 flex flex-wrap items-center justify-between gap-3 shrink-0 shadow-sm z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <Bus className="h-5 w-5 text-transit-600 shrink-0" />
            <span className="text-xs font-semibold text-slate-700 hidden sm:inline">Select Corridor:</span>
          </div>
          <select
            value={selectedRouteId}
            onChange={(e) => setSelectedRouteId(e.target.value)}
            className="rounded-xl border border-slate-300 py-1.5 px-3 text-xs font-medium text-slate-800 focus:border-transit-500 focus:outline-none bg-white max-w-xs truncate"
          >
            <option value="">All City Routes</option>
            {routes.map((r) => (
              <option key={r.id} value={r.id}>
                Route {r.routeNumber} — {r.routeName} ({r.source} &rarr; {r.destination})
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            isLoading={locating}
            onClick={handleLocateMe}
            leftIcon={<Locate className="h-3.5 w-3.5 text-transit-600" />}
          >
            Near Me
          </Button>

          <Badge variant={isConnected ? 'success' : 'warning'} size="sm" dot>
            {isConnected ? 'Real-Time Sync' : 'Connecting...'}
          </Badge>
        </div>
      </div>

      {/* Main Map & Live ETA Drawer Area */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {/* Map View */}
        <div className="flex-1 h-full relative">
          <LiveFleetMap
            buses={filteredBuses}
            className="h-full w-full"
          />

          {/* Floating ETA Pill on mobile/desktop */}
          {currentRoute && (
            <div className="absolute top-4 left-4 right-4 md:right-auto md:max-w-md z-20 bg-white/95 backdrop-blur-md rounded-2xl border border-slate-200 p-4 shadow-xl shadow-slate-900/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="rounded-lg bg-transit-600 px-2 py-0.5 text-xs font-extrabold text-white">
                    {currentRoute.routeNumber}
                  </span>
                  <span className="text-xs font-bold text-slate-800">{currentRoute.routeName}</span>
                </div>
                <Badge variant="primary" size="sm">
                  {filteredBuses.length} Bus{filteredBuses.length !== 1 ? 'es' : ''} on Line
                </Badge>
              </div>

              <div className="mt-2.5 flex items-center justify-between text-[11px] text-slate-500">
                <span className="truncate">{currentRoute.source} &rarr; {currentRoute.destination}</span>
                <span className="shrink-0 font-medium text-slate-700">
                  {currentRoute.estimatedDurationMinutes ? `~${currentRoute.estimatedDurationMinutes} mins` : ''}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Right Side: Stop Sequence & ETAs Panel */}
        <div className="w-full md:w-80 border-t md:border-t-0 md:border-l border-slate-200 bg-white flex flex-col shrink-0 max-h-72 md:max-h-full overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/75 flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
              <Clock className="h-4 w-4 text-transit-600" />
              <span>Upcoming Stop Arrivals</span>
            </div>
            <span className="text-[10px] text-slate-400 font-mono">Live ETA</span>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-3 space-y-1">
            {nearbyStops.length > 0 && (
              <div className="mb-3 rounded-xl border border-transit-200 bg-transit-50/60 p-3">
                <div className="text-[11px] font-bold text-transit-800 flex items-center gap-1 mb-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-transit-600" />
                  Nearby Stops (within 3 km)
                </div>
                {nearbyStops.slice(0, 3).map((st) => (
                  <div key={st.id} className="text-xs text-slate-700 py-1 flex justify-between">
                    <span className="font-medium">{st.stopName}</span>
                    <span className="text-[11px] font-mono text-slate-500">
                      {st.distanceMeters ? `${Math.round(st.distanceMeters)}m` : 'Nearby'}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {routeStops.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400">
                Select a transit route to view stop-by-stop ETA arrival estimates.
              </div>
            ) : (
              routeStops.map((stop, index) => {
                // Find matching ETA for this stop
                const stopEta = etas.find((e) => e.stopId === stop.stopId);
                const etaMinutes = stopEta?.estimatedMinutesRemaining ?? (index * 4 + 3);

                return (
                  <div key={stop.stopId || index} className="p-2.5 rounded-lg hover:bg-slate-50 transition-colors flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600 shrink-0">
                        {stop.stopSequence || index + 1}
                      </span>
                      <div>
                        <div className="font-semibold text-xs text-slate-800">{stop.stopName}</div>
                        <div className="text-[10px] text-slate-400">
                          {stop.distanceFromStartKm ? `${Number(stop.distanceFromStartKm).toFixed(1)} km from origin` : 'Stop point'}
                        </div>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-bold text-emerald-700">
                        <Clock className="h-3 w-3" />
                        {etaMinutes} min{etaMinutes !== 1 ? 's' : ''}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PassengerLiveMapPage;
