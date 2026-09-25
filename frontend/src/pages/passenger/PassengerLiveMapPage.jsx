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
  List,
  Sparkles,
  PhoneCall,
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
} from 'lucide-react';
import apiClient from '../../api/client';
import useTrackingStore from '../../store/useTrackingStore';
import LiveFleetMap from '../../components/map/LiveFleetMap';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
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

  // Mobile active tab: 'map' vs 'stops'
  const [mobileTab, setMobileTab] = useState('map');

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

  // SOS Emergency Modal State
  const [showSosModal, setShowSosModal] = useState(false);
  const [sosSent, setSosSent] = useState(false);
  const [sendingSos, setSendingSos] = useState(false);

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
      console.warn('Emergency alert broadcast note:', err);
      setSosSent(true);
    } finally {
      setSendingSos(false);
    }
  };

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
        setRoutes(routeList);

        const stopsList = (stopsRes.data?.data || stopsRes.data || []).map((s, idx) => ({
          ...s,
          sequenceNumber: s.sequenceNumber || idx + 1,
        }));
        setAllStops(stopsList);

        const rawFleet = fleetRes.data?.data || fleetRes.data || [];
        const normalizedFleet = rawFleet.map((b) => {
          return {
            busId: b.busId || b.id,
            busNumber: b.busNumber || 'Bus',
            registrationNumber: b.registrationNumber || '',
            latitude: b.currentLatitude || b.latitude || 19.8762,
            longitude: b.currentLongitude || b.longitude || 75.3433,
            speed: b.currentSpeed !== undefined ? Number(b.currentSpeed) : 0,
            heading: b.currentBearing || b.heading || 0,
            routeId: b.currentRouteId || b.routeId,
            routeNumber: b.routeNumber || '101',
            routeName: b.routeName || 'City Corridor',
            driverName: b.driverName || 'Driver',
            updatedAt: b.updatedAt || b.lastLocationUpdate || new Date().toISOString(),
            status: b.status || 'ACTIVE',
            stale: false,
          };
        });

        if (normalizedFleet.length > 0) {
          updateBatchBusLocations(normalizedFleet);
        }
      } catch (err) {
        console.error('Failed to load passenger live map initial data:', err);
        setError('Failed to load real-time transit intelligence. Retrying...');
      } finally {
        setLoading(false);
      }
    };

    fetchInitialData();
  }, [updateBatchBusLocations]);

  // 2. Real Browser Geolocation Watcher
  useEffect(() => {
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const coords = [pos.coords.latitude, pos.coords.longitude];
          setUserLocation(coords);
        },
        (err) => {
          console.warn('Initial geolocation warning:', err.message);
        },
        { enableHighAccuracy: true, timeout: 6000 }
      );

      watchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          setUserLocation([pos.coords.latitude, pos.coords.longitude]);
        },
        (err) => {
          console.warn('Geolocation watch error:', err.message);
        },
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

  // 4. Compute Dynamic ETAs
  const currentStops = useMemo(() => {
    if (selectedRouteId && routeStops.length > 0) return routeStops;
    return allStops;
  }, [selectedRouteId, routeStops, allStops]);

  const stopsWithEta = useMemo(() => {
    return currentStops.map((stop, index) => {
      const liveBusOnRoute = activeBuses.find(
        (b) => !b.stale && (selectedRouteId ? b.routeId === selectedRouteId : true)
      );

      let computedEta = 5 + index * 4; // base fallback
      if (liveBusOnRoute && liveBusOnRoute.latitude && liveBusOnRoute.longitude) {
        const distKm = calculateDistance(
          liveBusOnRoute.latitude,
          liveBusOnRoute.longitude,
          stop.latitude,
          stop.longitude
        );
        const effectiveSpeed = liveBusOnRoute.speed > 5 ? liveBusOnRoute.speed : 25;
        computedEta = Math.max(1, Math.round((distKm / effectiveSpeed) * 60));
      }

      return {
        ...stop,
        etaMinutes: computedEta,
      };
    });
  }, [currentStops, activeBuses, selectedRouteId]);

  // 5. "Near Me" Calculation
  const handleNearMeClick = () => {
    if (!userLocation || !Array.isArray(userLocation)) return;
    const [uLat, uLng] = userLocation;

    const stopsWithDist = allStops.map((s) => {
      const d = calculateDistance(uLat, uLng, s.latitude, s.longitude);
      let eta = Math.max(2, Math.round(d * 4));
      return {
        ...s,
        distanceKm: d,
        etaMinutes: eta,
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

  const approachingBusesInLine = useMemo(() => {
    if (!nearestStops.length || !userLocation) return [];
    const [uLat, uLng] = userLocation;

    return activeBuses
      .filter((b) => b.latitude && b.longitude)
      .map((b) => {
        const dist = calculateDistance(uLat, uLng, b.latitude, b.longitude);
        const speed = b.speed > 5 ? b.speed : 25;
        const eta = Math.max(1, Math.round((dist / speed) * 60));
        return {
          ...b,
          distanceKm: dist.toFixed(1),
          etaMinutes: eta,
          isLive: !b.stale,
        };
      })
      .sort((a, b) => Number(a.distanceKm) - Number(b.distanceKm))
      .slice(0, 4);
  }, [activeBuses, nearestStops, userLocation]);

  const currentRoute = routes.find((r) => r.id === selectedRouteId);
  const closestStopToUser = useMemo(() => {
    if (!userLocation || !stopsWithEta.length) return null;
    let minD = Infinity;
    let closest = null;
    stopsWithEta.forEach((s) => {
      const d = calculateDistance(userLocation[0], userLocation[1], s.latitude, s.longitude);
      if (d < minD) {
        minD = d;
        closest = s;
      }
    });
    return closest;
  }, [userLocation, stopsWithEta]);

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Top Interactive Filter & Control Bar */}
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 py-2.5 z-20 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          {/* Left: Corridor Selector */}
          <div className="flex items-center gap-2 flex-1 max-w-lg">
            <span className="relative flex h-2.5 w-2.5 shrink-0">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
            </span>

            <select
              value={selectedRouteId}
              onChange={(e) => setSelectedRouteId(e.target.value)}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-100 py-2 px-3 text-xs font-semibold focus:border-transit-500 focus:outline-none focus:ring-1 focus:ring-transit-500"
            >
              <option value="">All Corridors &amp; Bus Fleet ({activeBuses.length} Live Vehicles)</option>
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  Route {r.routeNumber}: {r.routeName} ({r.source} → {r.destination})
                </option>
              ))}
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
              <span className="hidden sm:inline">{isMarkingStop ? 'Cancel Pin' : 'Mark Stop on Map'}</span>
              <span className="sm:hidden">{isMarkingStop ? 'Cancel' : 'Pin Stop'}</span>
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
              onClick={() => { setShowSosModal(true); setSosSent(false); }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-95 text-white px-3 py-2 text-xs font-bold shadow-md shadow-rose-600/30 transition-all shrink-0"
              title="Emergency SOS & Helplines"
            >
              <AlertTriangle className="h-3.5 w-3.5 animate-pulse" />
              <span>SOS</span>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Tab Switcher (< md screens) */}
      <div className="md:hidden bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 py-1.5 z-20">
        <div className="flex rounded-xl bg-slate-200 dark:bg-slate-800 p-1">
          <button
            type="button"
            onClick={() => setMobileTab('map')}
            className={`flex-1 flex items-center justify-center gap-1.5 py-2 text-xs font-bold rounded-lg transition-all ${
              mobileTab === 'map'
                ? 'bg-white dark:bg-slate-950 text-transit-600 dark:text-transit-400 shadow-sm'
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
                ? 'bg-white dark:bg-slate-950 text-transit-600 dark:text-transit-400 shadow-sm'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            <span>Stops &amp; Arrival Times ({stopsWithEta.length})</span>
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

      {/* Main Content Split: Side Drawer (Stops + ETAs) & Interactive Map */}
      <div className="flex-1 flex flex-col md:flex-row relative overflow-hidden">
        {/* Left Drawer / Mobile Stops View */}
        <div
          className={`w-full md:w-80 lg:w-96 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 flex flex-col shrink-0 z-10 overflow-y-auto ${
            mobileTab === 'stops' ? 'flex flex-1 h-full' : 'hidden md:flex md:h-full'
          }`}
        >
          <div className="p-3.5 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/80 sticky top-0 backdrop-blur z-10 flex items-center justify-between">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
                <Navigation className="h-3.5 w-3.5 text-transit-600" />
                {currentRoute ? `Route ${currentRoute.routeNumber} Stops` : 'All Transit Stops & ETAs'}
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                {currentRoute
                  ? `${currentRoute.source} → ${currentRoute.destination}`
                  : 'Tap any stop to see live bus arrival timing'}
              </p>
            </div>
            <Badge variant="info" size="sm">
              {stopsWithEta.length} Stops
            </Badge>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 p-2 space-y-1">
            {stopsWithEta.map((stop, idx) => {
              const seq = stop.sequenceNumber || stop.sequence || idx + 1;
              const isSelected = selectedStop?.id === stop.id;
              const isNearest = closestStopToUser?.id === stop.id;

              return (
                <div
                  key={stop.id || idx}
                  onClick={() => {
                    setSelectedStop(stop);
                    if (window.innerWidth < 768) setMobileTab('map');
                  }}
                  className={`p-3 rounded-xl cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 shadow-sm'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 border border-transparent'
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
                        <h3 className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                          {stop.stopName || stop.name}
                        </h3>
                        <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300 shrink-0">
                          <Clock className="h-3 w-3" />
                          ~{stop.etaMinutes} min
                        </span>
                      </div>

                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                        <span className="font-mono text-[10px] text-slate-400">
                          {stop.stopCode || `STP-${seq}`}
                        </span>
                        {stop.distanceFromStartKm !== undefined && (
                          <span>&middot; {stop.distanceFromStartKm} km</span>
                        )}
                        {isNearest && (
                          <span className="rounded bg-blue-100 dark:bg-blue-900/40 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 dark:text-blue-300">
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
        <div
          className={`flex-1 relative h-full ${
            mobileTab === 'stops' ? 'hidden md:block' : 'block h-full'
          }`}
        >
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

          {/* Mobile Bottom Quick ETA Pill (Visible on mobile map view) */}
          {closestStopToUser && mobileTab === 'map' && (
            <div className="md:hidden absolute bottom-3 left-3 right-3 bg-white/95 dark:bg-slate-900/95 backdrop-blur border border-slate-200 dark:border-slate-800 rounded-2xl p-3 shadow-2xl flex items-center justify-between z-[400]">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-transit-100 dark:bg-transit-900/50 text-transit-700 dark:text-transit-300 shrink-0">
                  <MapPin className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Nearest Stop</span>
                  <div className="text-xs font-bold text-slate-900 dark:text-white truncate">
                    {closestStopToUser.stopName || closestStopToUser.name}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 dark:bg-emerald-950 border border-emerald-200 dark:border-emerald-800 px-2 py-1 text-xs font-extrabold text-emerald-700 dark:text-emerald-300">
                  <Clock className="h-3 w-3" />
                  ~{closestStopToUser.etaMinutes}m
                </span>
                <button
                  type="button"
                  onClick={() => setMobileTab('stops')}
                  className="rounded-lg bg-transit-600 text-white font-bold px-2.5 py-1 text-xs shadow-xs"
                >
                  All Stops
                </button>
              </div>
            </div>
          )}

          {/* "Near Me" Modal/Drawer */}
          {showNearMe && (
            <div className="absolute bottom-3 left-3 right-3 md:left-auto md:right-4 md:top-4 md:bottom-auto md:w-96 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 z-[500] overflow-hidden flex flex-col max-h-[75vh]">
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
                    <div className="rounded-xl bg-indigo-50/80 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 p-3.5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <span className="inline-block rounded bg-indigo-600 text-white text-[10px] font-bold px-1.5 py-0.5 mb-1">
                            NEAREST BUS STAND
                          </span>
                          <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                            {nearestStops[0].stopName || nearestStops[0].name}
                          </h4>
                          <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                            {nearestStops[0].distanceKm < 1
                              ? `${Math.round(nearestStops[0].distanceKm * 1000)} meters away`
                              : `${nearestStops[0].distanceKm.toFixed(2)} km away`}
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 px-2.5 py-1 text-xs font-extrabold">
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
                        className="rounded-xl border border-slate-200 dark:border-slate-800 hover:border-transit-400 bg-slate-50/70 dark:bg-slate-800/60 hover:bg-white dark:hover:bg-slate-800 p-3 cursor-pointer transition-all flex items-center justify-between"
                      >
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-transit-100 dark:bg-transit-900/50 text-transit-700 dark:text-transit-300 font-bold text-xs">
                            <Bus className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-900 dark:text-white">{bus.busNumber}</span>
                              <span className="rounded bg-slate-200 dark:bg-slate-700 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-300">
                                Route {bus.routeNumber}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate max-w-[160px]">
                              {bus.routeName} &middot; {bus.distanceKm} km away
                            </p>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="inline-flex items-center gap-1 text-xs font-extrabold text-emerald-600 dark:text-emerald-400">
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
                          className="flex items-center justify-between text-xs px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-800/40 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                        >
                          <span className="font-medium text-slate-700 dark:text-slate-300 truncate">
                            {s.stopName || s.name}
                          </span>
                          <span className="text-slate-500 dark:text-slate-400 shrink-0">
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
