import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  MapPin,
  Navigation,
  Map as MapIcon,
  AlertCircle,
  Clock,
  Bus,
  Crosshair,
  X,
  ArrowRight,
} from 'lucide-react';
import apiClient from '../../api/client';
import useTrackingStore from '../../store/useTrackingStore';
import LiveFleetMap from '../../components/map/LiveFleetMap';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const DEFAULT_CENTER = [19.8762, 75.3433]; // Aurangabad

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

export const PassengerLiveMapPage = () => {
  const [routes, setRoutes] = useState([]);
  const [selectedRouteId, setSelectedRouteId] = useState('');
  const [routeStops, setRouteStops] = useState([]);
  const [allStops, setAllStops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [userLocation, setUserLocation] = useState(DEFAULT_CENTER);
  const [nearestStops, setNearestStops] = useState([]);
  const [showNearMe, setShowNearMe] = useState(false);
  const [selectedBusId, setSelectedBusId] = useState(null);
  const [selectedStop, setSelectedStop] = useState(null);

  // Interactive Mark New Bus Stop on Map state
  const [isMarkingStop, setIsMarkingStop] = useState(false);
  const [draftStop, setDraftStop] = useState(null);
  const [newStopName, setNewStopName] = useState('');
  const [newStopCode, setNewStopCode] = useState('');
  const [savingStop, setSavingStop] = useState(false);

  const watchIdRef = useRef(null);
  const { buses, isConnected, updateBatchBusLocations } = useTrackingStore();
  const activeBuses = useMemo(() => Object.values(buses), [buses]);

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

  // 1. Initial Load: Fetch active routes, all bus stops, and fleet locations
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading(true);
        const [routesRes, stopsRes, fleetRes] = await Promise.all([
          apiClient.get('/routes/active'),
          apiClient
            .get('/stops/nearby', { params: { lat: 19.8762, lon: 75.3433, radiusKm: 25.0 } })
            .catch(() => ({ data: [] })),
          apiClient.get('/tracking/fleet').catch(() => apiClient.get('/buses/active')),
        ]);

        const routeList = (routesRes.data?.data || routesRes.data || [])
          .filter((r) => r.routeNumber && !r.routeNumber.startsWith('R-'))
          .slice(0, 5);
        const stopList = (stopsRes.data?.data || stopsRes.data || [])
          .filter((s) => !s.stopCode?.startsWith('S1-') && !s.stopCode?.startsWith('S2-') && !s.stopCode?.startsWith('S3-'))
          .slice(0, 5);
        const rawFleet = fleetRes.data?.data || fleetRes.data?.content || fleetRes.data || [];
        const fleetList = (Array.isArray(rawFleet) ? rawFleet : [])
          .filter((b) => !b.busNumber?.startsWith('MNT-') && !b.busNumber?.startsWith('B-'))
          .slice(0, 5);

        setRoutes(routeList);
        setAllStops(stopList);

        if (fleetList.length > 0) {
          updateBatchBusLocations(fleetList);
        } else {
          // Fallback to /buses/active so the 5 stationary buses (including Harsul T-Point bus) appear on map at 0 km/h
          const busesRes = await apiClient.get('/buses/active').catch(() => ({ data: [] }));
          const activeList = (busesRes.data?.content || busesRes.data || []).slice(0, 5);
          updateBatchBusLocations(activeList);
        }

        if (routeList.length > 0) {
          setSelectedRouteId(routeList[0].id || routeList[0]._id);
        }
      } catch (err) {
        console.error('Failed to load transit data', err);
        setError('Could not load live transit network');
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
    const interval = setInterval(async () => {
      try {
        const fleetRes = await apiClient.get('/tracking/fleet').catch(() => apiClient.get('/buses/active'));
        const fleetList = fleetRes.data?.data || fleetRes.data?.content || fleetRes.data || [];
        if (Array.isArray(fleetList)) {
          updateBatchBusLocations(fleetList);
        }
      } catch (e) {
        // silent poll fallback
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [updateBatchBusLocations]);

  // 2. Fetch route stops whenever selectedRouteId changes
  useEffect(() => {
    if (!selectedRouteId) {
      setRouteStops([]);
      return;
    }

    const fetchRouteDetails = async () => {
      try {
        const res = await apiClient.get(`/routes/${selectedRouteId}/details`);
        const stops = res.data?.data?.stops || res.data?.stops || [];
        setRouteStops(stops);
      } catch (err) {
        console.warn('Failed to load route stops', err);
      }
    };
    fetchRouteDetails();
  }, [selectedRouteId]);

  // 3. Watch user GPS location (displayed as small blue human icon without blinking or coordinate text)
  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        },
        () => {
          setUserLocation(DEFAULT_CENTER);
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );

      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        },
        null,
        { enableHighAccuracy: true, maximumAge: 10000 }
      );
    }

    return () => {
      if (watchIdRef.current) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, []);

  // 4. Compute ETA in minutes for a given stop
  const computeStopEtaMinutes = (stop, idx = 0) => {
    const stopLat = stop.latitude;
    const stopLng = stop.longitude;
    if (!stopLat || !stopLng) return stop.estimatedTimeFromStartMin || (idx + 1) * 4;

    const liveMovingBuses = activeBuses.filter((b) => !b.stale && (b.latitude || b.currentLatitude));
    if (liveMovingBuses.length > 0) {
      let minMins = Infinity;
      liveMovingBuses.forEach((bus) => {
        const bLat = bus.latitude || bus.currentLatitude;
        const bLng = bus.longitude || bus.currentLongitude;
        const distKm = calculateDistance(stopLat, stopLng, bLat, bLng);
        const speedKmh = bus.speed && bus.speed > 5 ? bus.speed : 24;
        const mins = Math.max(1, Math.round((distKm / speedKmh) * 60));
        if (mins < minMins) minMins = mins;
      });
      if (minMins !== Infinity) return minMins;
    }

    // Scheduled corridor frequency ETA when no live driver is actively streaming
    if (stop.estimatedTimeFromStartMin && stop.estimatedTimeFromStartMin > 0) {
      return stop.estimatedTimeFromStartMin;
    }
    return (idx + 1) * 4;
  };

  // Attach etaMinutes to every stop so both the map pins and side panels display ETAs
  const stopsWithEta = useMemo(() => {
    const rawStops = routeStops.length > 0 ? routeStops : allStops;
    return rawStops.map((s, idx) => ({
      ...s,
      etaMinutes: computeStopEtaMinutes(s, idx),
    }));
  }, [routeStops, allStops, activeBuses]);

  // Compute nearest stop to user
  const closestStopToUser = useMemo(() => {
    if (!userLocation || stopsWithEta.length === 0) return null;
    let best = null;
    let bestDist = Infinity;
    stopsWithEta.forEach((s) => {
      const d = calculateDistance(userLocation[0], userLocation[1], s.latitude, s.longitude);
      if (d < bestDist) {
        bestDist = d;
        best = { ...s, distanceKm: d };
      }
    });
    return best;
  }, [userLocation, stopsWithEta]);

  // 5. Handle "Near Me" button click: find nearest bus stands & approaching buses in line
  const handleNearMeClick = async () => {
    const loc = userLocation || DEFAULT_CENTER;
    const candidates = allStops.length > 0 ? allStops : stopsWithEta;

    const sorted = candidates
      .filter((s) => s.latitude && s.longitude)
      .map((s, idx) => {
        const distKm = calculateDistance(loc[0], loc[1], s.latitude, s.longitude);
        const etaMinutes = computeStopEtaMinutes(s, idx);
        return {
          ...s,
          distanceKm: distKm,
          etaMinutes,
        };
      })
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 4);

    setNearestStops(sorted);
    if (sorted.length > 0) {
      setSelectedStop(sorted[0]);
    }
    setShowNearMe(true);
  };

  // Compute approaching buses in line for the Near Me panel
  const approachingBusesInLine = useMemo(() => {
    const targetStop = nearestStops[0] || closestStopToUser;
    if (!targetStop) return [];

    // Check active buses or scheduled corridor buses
    if (activeBuses.length > 0) {
      return activeBuses
        .filter((b) => b.latitude && b.longitude)
        .map((bus, i) => {
          const distKm = calculateDistance(
            targetStop.latitude,
            targetStop.longitude,
            bus.latitude,
            bus.longitude
          );
          const effectiveSpeed = !bus.stale && bus.speed > 5 ? bus.speed : 24;
          const etaMins = Math.max(2, Math.round((distKm / effectiveSpeed) * 60));
          const matchedRoute = routes.find((r) => r.id === bus.routeId) || routes[i % Math.max(1, routes.length)];
          return {
            busId: bus.busId,
            busNumber: bus.busNumber || bus.registrationNumber || `Bus #${i + 1}`,
            routeNumber: bus.routeNumber || matchedRoute?.routeNumber || '101',
            routeName: bus.routeName || matchedRoute?.routeName || 'City Corridor',
            distanceKm: distKm.toFixed(1),
            etaMinutes: etaMins,
            isLive: !bus.stale && bus.speed > 3,
          };
        })
        .sort((a, b) => a.etaMinutes - b.etaMinutes)
        .slice(0, 3);
    }

    // Fallback scheduled line buses from routes
    return routes.slice(0, 3).map((r, idx) => ({
      busId: r.id,
      busNumber: `MH-20-BL-100${idx + 1}`,
      routeNumber: r.routeNumber,
      routeName: `${r.source} → ${r.destination}`,
      distanceKm: ((idx + 1) * 1.4).toFixed(1),
      etaMinutes: (idx + 1) * 5,
      isLive: false,
    }));
  }, [nearestStops, closestStopToUser, activeBuses, routes]);

  const currentRoute = routes.find((r) => (r.id || r._id) === selectedRouteId);

  if (loading) {
    return (
      <div className="flex h-[calc(100vh-4rem)] items-center justify-center bg-slate-50">
        <LoadingSpinner size="lg" message="Loading bus stops, routes & live ETA..." />
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-slate-50 relative overflow-hidden">
      {/* Clean Responsive Top Control Bar (No GPS Coordinates Number Badge) */}
      <div className="bg-white border-b border-slate-200 px-4 py-2.5 sm:px-6 shadow-sm z-20 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2.5 max-w-7xl mx-auto">
          {/* Left: Live Status & Route Dropdown */}
          <div className="flex items-center gap-3 flex-1 min-w-[220px]">
            <div className="flex items-center gap-2 shrink-0">
              <span className="h-2.5 w-2.5 rounded-full bg-emerald-500"></span>
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider hidden sm:inline">
                Transit Map
              </span>
            </div>

            <select
              value={selectedRouteId}
              onChange={(e) => {
                setSelectedRouteId(e.target.value);
                setShowNearMe(false);
              }}
              className="flex-1 max-w-xs sm:max-w-sm rounded-xl border border-slate-300 bg-slate-50 py-2 px-3 text-xs font-semibold text-slate-800 focus:border-transit-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-transit-500/20"
            >
              <option value="">All City Bus Stops ({allStops.length})</option>
              {routes.map((r) => (
                <option key={r.id || r._id} value={r.id || r._id}>
                  Route {r.routeNumber} — {r.source} → {r.destination}
                </option>
              ))}
            </select>
          </div>

          {/* Right: Nearest Stop Summary & "Near Me" Button */}
          <div className="flex items-center gap-2">
            {closestStopToUser && (
              <button
                type="button"
                onClick={handleNearMeClick}
                className="hidden lg:flex items-center gap-1.5 rounded-xl bg-indigo-50 border border-indigo-200 px-3 py-1.5 text-xs text-indigo-800 hover:bg-indigo-100 transition-colors"
              >
                <MapPin className="h-3.5 w-3.5 text-indigo-600 shrink-0" />
                <span>
                  Nearest Stand: <strong>{closestStopToUser.stopName || closestStopToUser.name}</strong> (
                  ~{closestStopToUser.etaMinutes}m ETA)
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                setIsMarkingStop(!isMarkingStop);
                setDraftStop(null);
              }}
              className={`rounded-xl px-3 py-2 text-xs font-bold border transition-all flex items-center gap-1.5 ${
                isMarkingStop
                  ? 'bg-rose-600 text-white border-rose-600 shadow-md'
                  : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-300'
              }`}
            >
              <MapPin className="h-3.5 w-3.5 text-rose-500" />
              <span>{isMarkingStop ? 'Cancel Pin' : 'Mark Stop on Map'}</span>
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
          </div>
        </div>
      </div>

      {/* Floating Banner when Marking a New Bus Stop on the Map */}
      {isMarkingStop && (
        <form
          onSubmit={handleSaveNewStopFromMap}
          className="bg-rose-50 border-b border-rose-200 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 z-20"
        >
          <div className="flex items-center gap-2 text-xs font-bold text-rose-800">
            <MapPin className="h-4 w-4 text-rose-600" />
            <span>
              {draftStop
                ? `Selected Pin: (${draftStop.latitude}, ${draftStop.longitude})`
                : 'Click any exact street location on the map below to place a new Bus Stop pin'}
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
                className="rounded-lg border border-rose-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none"
              />
              <input
                type="text"
                value={newStopCode}
                onChange={(e) => setNewStopCode(e.target.value)}
                placeholder="Code"
                className="w-24 rounded-lg border border-rose-300 bg-white px-2.5 py-1.5 text-xs focus:outline-none"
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
        <div className="bg-rose-50 border-b border-rose-200 text-rose-700 px-4 py-2 text-xs flex items-center gap-2 z-20">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Main Content Split: Side Drawer (Stops + ETAs) & Interactive Map */}
      <div className="flex-1 flex flex-col md:flex-row relative overflow-hidden">
        {/* Left Drawer: Bus Stops & Live ETAs */}
        <div className="w-full md:w-80 lg:w-96 bg-white border-r border-slate-200 flex flex-col shrink-0 z-10 order-2 md:order-1 h-64 md:h-full overflow-y-auto">
          <div className="p-3.5 border-b border-slate-100 bg-slate-50/80 sticky top-0 backdrop-blur z-10 flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
                <Navigation className="h-3.5 w-3.5 text-transit-600" />
                {currentRoute ? `Route ${currentRoute.routeNumber} Stops & ETA` : 'All Bus Stops & ETA'}
              </h2>
              <p className="text-[11px] text-slate-500 truncate mt-0.5">
                {currentRoute
                  ? `${currentRoute.source} → ${currentRoute.destination}`
                  : 'Click any bus stop to view bus arrival time'}
              </p>
            </div>
            <Badge variant="info" size="sm">
              {stopsWithEta.length} Stops
            </Badge>
          </div>

          <div className="divide-y divide-slate-100 p-2">
            {stopsWithEta.map((stop, idx) => {
              const seq = stop.sequenceNumber || stop.sequence || idx + 1;
              const isSelected = selectedStop?.id === stop.id;
              const isNearest = closestStopToUser?.id === stop.id;

              return (
                <div
                  key={stop.id || idx}
                  onClick={() => setSelectedStop(stop)}
                  className={`p-3 rounded-xl cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-indigo-50 border border-indigo-200 shadow-sm'
                      : 'hover:bg-slate-50 border border-transparent'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-white text-xs font-bold shadow-sm ${
                        isSelected ? 'bg-amber-500' : 'bg-indigo-600'
                      }`}
                    >
                      {seq}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-xs font-bold text-slate-800 truncate">
                          {stop.stopName || stop.name}
                        </h3>
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 border border-emerald-200 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700 shrink-0">
                          <Clock className="h-3 w-3" />
                          ~{stop.etaMinutes} min
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
                        <span className="font-mono text-[10px] text-slate-400">
                          {stop.stopCode || `STP-${seq}`}
                        </span>
                        {stop.distanceFromStartKm !== undefined && (
                          <span>&middot; {stop.distanceFromStartKm} km</span>
                        )}
                        {isNearest && (
                          <span className="rounded bg-blue-100 px-1.5 py-0.2 text-[10px] font-bold text-blue-700">
                            Nearest to you
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Area: Interactive Leaflet Map */}
        <div className="flex-1 relative order-1 md:order-2 h-full">
          <LiveFleetMap
            buses={activeBuses}
            stops={showNearMe && nearestStops.length > 0 ? nearestStops : stopsWithEta}
            showRoutePath={Boolean(selectedRouteId) && !showNearMe}
            onMapClick={isMarkingStop ? handleMapClickToMarkStop : null}
            draftStopLocation={draftStop}
            userLocation={userLocation}
            selectedBusId={selectedBusId}
            selectedStopId={selectedStop?.id}
            onSelectBus={(id) => setSelectedBusId(id)}
            onSelectStop={(stop) => setSelectedStop(stop)}
            onLocateMe={handleNearMeClick}
            center={userLocation || DEFAULT_CENTER}
            zoom={14}
            className="h-full w-full"
          />

          {/* "Near Me" Modal/Drawer: Nearest Bus Stand & Nearest Buses Coming in Line */}
          {showNearMe && (
            <div className="absolute bottom-3 left-3 right-3 md:left-auto md:right-4 md:top-4 md:bottom-auto md:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200 z-[500] overflow-hidden flex flex-col max-h-[75vh]">
              <div className="p-4 bg-gradient-to-r from-indigo-600 to-transit-600 text-white flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-indigo-100">
                    <Crosshair className="h-3.5 w-3.5" />
                    <span>Near Me Transit Radar</span>
                  </div>
                  <h3 className="text-sm font-bold mt-0.5">Nearest Bus Stand &amp; Line Buses</h3>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNearMe(false)}
                  className="rounded-full p-1.5 bg-white/10 hover:bg-white/20 text-white transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="p-4 overflow-y-auto space-y-4">
                {/* Section 1: Nearest Bus Stand */}
                {nearestStops.length > 0 && (
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                      1. Nearest Bus Stand to You
                    </span>
                    <div className="rounded-xl bg-indigo-50/80 border border-indigo-200 p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block rounded bg-indigo-600 text-white text-[10px] font-bold px-1.5 py-0.5 mb-1">
                            NEAREST BUS STAND
                          </span>
                          <h4 className="text-sm font-bold text-slate-900">
                            {nearestStops[0].stopName || nearestStops[0].name}
                          </h4>
                          <p className="text-xs text-slate-600 mt-0.5">
                            {nearestStops[0].distanceKm < 1
                              ? `${Math.round(nearestStops[0].distanceKm * 1000)} meters away`
                              : `${nearestStops[0].distanceKm.toFixed(2)} km away`}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 text-emerald-800 px-2.5 py-1 text-xs font-extrabold">
                            <Clock className="h-3.5 w-3.5" />
                            ~{nearestStops[0].etaMinutes} min
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Section 2: Nearest Buses Coming in Line */}
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
                    2. Nearest Buses Coming in Line
                  </span>
                  <div className="space-y-2">
                    {approachingBusesInLine.map((bus, idx) => (
                      <div
                        key={bus.busId || idx}
                        onClick={() => setSelectedBusId(bus.busId)}
                        className="rounded-xl border border-slate-200 hover:border-transit-400 bg-slate-50/70 hover:bg-white p-3 cursor-pointer transition-all flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-transit-100 text-transit-700 font-bold text-xs">
                            <Bus className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-900">{bus.busNumber}</span>
                              <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                                Route {bus.routeNumber}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 truncate max-w-[160px]">
                              {bus.routeName} &middot; {bus.distanceKm} km away
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-600">
                            <Clock className="h-3.5 w-3.5" />
                            <span>{bus.etaMinutes} min</span>
                          </div>
                          <div className="text-[10px] text-slate-400">
                            {bus.isLive ? 'Live GPS' : 'In Line'}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Additional nearby stops */}
                {nearestStops.length > 1 && (
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1.5">
                      Other Nearby Stops
                    </span>
                    <div className="space-y-1.5">
                      {nearestStops.slice(1).map((s, idx) => (
                        <div
                          key={s.id || idx}
                          onClick={() => setSelectedStop(s)}
                          className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 cursor-pointer"
                        >
                          <span className="font-medium text-slate-700 truncate">
                            {s.stopName || s.name}
                          </span>
                          <span className="text-slate-500 shrink-0">
                            {s.distanceKm.toFixed(1)} km &middot; ~{s.etaMinutes}m
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default PassengerLiveMapPage;
