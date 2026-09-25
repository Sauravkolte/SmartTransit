import React, { useEffect, useState, useRef } from 'react';
import {
  MapContainer,
  TileLayer,
  Marker,
  Popup,
  Tooltip,
  Polyline,
  Circle,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import { Bus, Navigation, Gauge, Clock, MapPin, Compass, CheckCircle2, ShieldCheck } from 'lucide-react';
import Badge from '../common/Badge';

// Cache OSRM street geometries by coordinate key to avoid redundant network calls
const osrmRouteCache = new Map();

// Helper component to handle map panning and route bounds without resetting on every GPS tick
const MapController = ({ selectedBus, stopsKey, fitCoordinates, followSelectedBus }) => {
  const map = useMap();
  const lastStopsKeyRef = useRef('');

  // Pan smoothly when following a moving bus
  useEffect(() => {
    if (selectedBus && selectedBus.latitude && selectedBus.longitude && followSelectedBus) {
      map.panTo([selectedBus.latitude, selectedBus.longitude], { animate: true, duration: 0.8 });
    }
  }, [selectedBus?.latitude, selectedBus?.longitude, followSelectedBus, map]);

  // Only fit bounds when the route/stops selection actually changes
  useEffect(() => {
    if (stopsKey && stopsKey !== lastStopsKeyRef.current && fitCoordinates && fitCoordinates.length > 1) {
      lastStopsKeyRef.current = stopsKey;
      try {
        const bounds = L.latLngBounds(fitCoordinates);
        map.fitBounds(bounds, { padding: [45, 45], maxZoom: 15 });
      } catch (e) {
        // ignore bounds error
      }
    }
  }, [stopsKey, fitCoordinates, map]);

  return null;
};

// Component to capture exact map clicks for marking a new Bus Stop
const MapClickHandler = ({ onMapClick }) => {
  useMapEvents({
    click(e) {
      if (onMapClick) {
        onMapClick({
          latitude: Number(e.latlng.lat.toFixed(6)),
          longitude: Number(e.latlng.lng.toFixed(6)),
        });
      }
    },
  });
  return null;
};

// Custom SVG Bus Marker rotated by heading degree
const createBusIcon = (heading = 0, isSelected = false, speed = 0, busNumber = '', isStale = false, isConfirmed = false) => {
  const isMoving = speed > 1 && !isStale;
  let color = isConfirmed ? '#059669' : isMoving ? '#0284c7' : '#d97706';
  if (isStale) {
    color = '#64748b';
  }
  const pulse = !isStale
    ? `<span class="absolute -top-1 -right-1 flex h-3 w-3"><span class="animate-ping absolute inline-flex h-full w-full rounded-full ${
        isConfirmed ? 'bg-emerald-400' : 'bg-sky-400'
      } opacity-75"></span><span class="relative inline-flex rounded-full h-3 w-3 ${
        isConfirmed ? 'bg-emerald-500' : 'bg-sky-500'
      }"></span></span>`
    : '';

  return L.divIcon({
    className: 'custom-bus-marker',
    html: `
      <div class="relative flex flex-col items-center justify-center">
        <div class="mb-0.5 px-2 py-0.5 rounded-full ${
          isConfirmed ? 'bg-emerald-700 ring-2 ring-emerald-300' : 'bg-slate-900/95'
        } text-[10px] font-extrabold text-white shadow-md whitespace-nowrap border border-white/20">
          🚌 Bus ${busNumber || 'Live'} ${isMoving ? `· ${Math.round(speed)} km/h` : '· Online'}
        </div>
        <div class="relative flex items-center justify-center">
          <div style="transform: rotate(${heading}deg); transition: transform 0.5s ease-out;" 
               class="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-xl border-2 ${
                 isConfirmed
                   ? 'border-emerald-600 ring-4 ring-emerald-400/40'
                   : isSelected
                   ? 'border-indigo-600 ring-4 ring-indigo-400/40'
                   : 'border-slate-300'
               }">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.2 6 18.2 6H5.8C4.8 6 3.9 6.8 3.6 7.8l-1.4 5c-.1.4-.2.8-.2 1.2 0 .4.1.8.2 1.2C2.5 16.3 3 18 3 18h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>
            </svg>
          </div>
          ${pulse}
        </div>
      </div>
    `,
    iconSize: [72, 56],
    iconAnchor: [36, 44],
    popupAnchor: [0, -40],
  });
};

// Small Blue Human/Person SVG Icon for User Location
const createUserLocationIcon = () => {
  return L.divIcon({
    className: 'custom-user-marker',
    html: `
      <div class="relative flex items-center justify-center">
        <div class="flex h-7 w-7 items-center justify-center rounded-full bg-blue-600 text-white shadow-md border-2 border-white ring-2 ring-blue-500/30">
          <svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="currentColor" stroke="none">
            <path d="M12 2a4 4 0 1 1-4 4 4 4 0 0 1 4-4m0 10c-4.42 0-8 2.69-8 6v2h16v-2c0-3.31-3.58-6-8-6z"/>
          </svg>
        </div>
      </div>
    `,
    iconSize: [28, 28],
    iconAnchor: [14, 14],
    popupAnchor: [0, -14],
  });
};

// Bus Stop Marker Icon:
// - In Admin/Driver view (isPassengerView=false): shows sequence number (1, 2, 3...)
// - In Passenger view (isPassengerView=true): removes stop number and shows Vehicle/Bus Number badge instead;
//   only displays the ETA badge if the passenger has confirmed the bus (showEta=true).
const createStopIcon = ({
  sequence = 1,
  isSelected = false,
  etaMinutes = undefined,
  isPassengerView = false,
  busLabel = '',
  showEta = true,
}) => {
  const etaBadge =
    showEta && etaMinutes !== undefined
      ? `<div class="mt-0.5 px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold shadow-sm whitespace-nowrap border border-emerald-200">
           ~${etaMinutes}m
         </div>`
      : '';

  if (isPassengerView) {
    return L.divIcon({
      className: 'custom-stop-marker',
      html: `
        <div class="flex flex-col items-center justify-center">
          <div class="px-2 py-0.5 rounded-full ${
            isSelected
              ? 'bg-amber-500 ring-4 ring-amber-300 text-slate-950'
              : 'bg-indigo-600 hover:bg-indigo-500 ring-2 ring-indigo-200 text-white'
          } text-[10px] font-extrabold shadow-md border-2 border-white whitespace-nowrap flex items-center gap-1">
            <span>🚌 ${busLabel || 'Bus'}</span>
          </div>
          ${etaBadge}
        </div>
      `,
      iconSize: [68, 44],
      iconAnchor: [34, 20],
      popupAnchor: [0, -20],
    });
  }

  return L.divIcon({
    className: 'custom-stop-marker',
    html: `
      <div class="flex flex-col items-center justify-center">
        <div class="flex h-7 w-7 items-center justify-center rounded-full ${
          isSelected ? 'bg-amber-500 ring-4 ring-amber-300' : 'bg-indigo-600 ring-2 ring-indigo-200'
        } text-white text-xs font-extrabold shadow-md border-2 border-white">
          ${sequence}
        </div>
        ${etaBadge}
      </div>
    `,
    iconSize: [40, 48],
    iconAnchor: [20, 20],
    popupAnchor: [0, -20],
  });
};

// Draft New Bus Stop Marker Icon when marking an exact stop on the map
const createDraftStopIcon = () => {
  return L.divIcon({
    className: 'custom-draft-stop-marker',
    html: `
      <div class="flex flex-col items-center justify-center">
        <div class="mb-0.5 px-2 py-0.5 rounded-full bg-rose-600 text-[10px] font-bold text-white shadow-md whitespace-nowrap">
          New Stop Pin
        </div>
        <div class="flex h-8 w-8 items-center justify-center rounded-full bg-rose-600 text-white shadow-xl border-2 border-white ring-4 ring-rose-400/50">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
            <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>
          </svg>
        </div>
      </div>
    `,
    iconSize: [60, 52],
    iconAnchor: [30, 44],
    popupAnchor: [0, -40],
  });
};

export const LiveFleetMap = ({
  buses = [],
  stops = [],
  userLocation = null,
  selectedBusId = null,
  selectedStopId = null,
  onSelectBus = () => {},
  onSelectStop = () => {},
  onLocateMe = null,
  onMapClick = null,
  draftStopLocation = null,
  showRoutePath = true,
  followSelectedBus = false,
  onRoadGeometryLoaded = null,
  routePolyline = null,
  center = [19.8762, 75.3433],
  zoom = 13,
  className = 'h-full w-full',
  isPassengerView = false,
  confirmedBusId = null,
  onConfirmBus = null,
}) => {
  const [streetPath, setStreetPath] = useState(null);
  const selectedBus = buses.find((b) => b.busId === selectedBusId);

  // Ordered stops for the route
  const orderedStops = React.useMemo(() => {
    if (!stops || stops.length === 0) return [];
    return [...stops]
      .filter((s) => s.latitude && s.longitude)
      .sort((a, b) => (a.sequenceNumber || a.sequence || 0) - (b.sequenceNumber || b.sequence || 0));
  }, [stops]);

  const stopsKey = React.useMemo(() => {
    if (!showRoutePath || orderedStops.length < 2) return '';
    return orderedStops.map((s) => `${s.latitude.toFixed(4)},${s.longitude.toFixed(4)}`).join('|');
  }, [orderedStops, showRoutePath]);

  // Fetch real road-following geometry from OSRM Driving API whenever stopsKey changes
  useEffect(() => {
    if (!showRoutePath || orderedStops.length < 2) {
      setStreetPath(null);
      return;
    }

    if (routePolyline && routePolyline.length > 1) {
      setStreetPath(routePolyline);
      if (onRoadGeometryLoaded) onRoadGeometryLoaded(routePolyline);
      return;
    }

    if (osrmRouteCache.has(stopsKey)) {
      const cached = osrmRouteCache.get(stopsKey);
      setStreetPath(cached);
      if (onRoadGeometryLoaded) onRoadGeometryLoaded(cached);
      return;
    }

    let cancelled = false;
    const fetchStreetGeometry = async () => {
      try {
        const coordString = orderedStops
          .map((s) => `${s.longitude},${s.latitude}`)
          .join(';');
        const url = `https://router.project-osrm.org/route/v1/driving/${coordString}?overview=full&geometries=geojson`;
        const response = await fetch(url);
        const data = await response.json();

        if (!cancelled && data?.routes?.[0]?.geometry?.coordinates?.length > 1) {
          const roadLatLngs = data.routes[0].geometry.coordinates.map(([lng, lat]) => [lat, lng]);
          osrmRouteCache.set(stopsKey, roadLatLngs);
          setStreetPath(roadLatLngs);
          if (onRoadGeometryLoaded) onRoadGeometryLoaded(roadLatLngs);
          return;
        }
      } catch (err) {
        // Fallback to interpolated stop segments if offline
      }

      if (!cancelled) {
        const fallbackPoints = orderedStops.map((s) => [s.latitude, s.longitude]);
        setStreetPath(fallbackPoints);
        if (onRoadGeometryLoaded) onRoadGeometryLoaded(fallbackPoints);
      }
    };

    fetchStreetGeometry();
    return () => {
      cancelled = true;
    };
  }, [stopsKey, showRoutePath, routePolyline, orderedStops, onRoadGeometryLoaded]);

  const fitCoordinates = React.useMemo(() => {
    if (orderedStops.length > 1) {
      return orderedStops.map((s) => [s.latitude, s.longitude]);
    }
    return null;
  }, [orderedStops]);

  const defaultAvailableBus = buses[0] || null;

  return (
    <div className={`relative ${className}`}>
      <MapContainer
        center={userLocation || center}
        zoom={zoom}
        scrollWheelZoom={true}
        className={`h-full w-full z-0 ${onMapClick ? 'cursor-crosshair' : ''}`}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController
          selectedBus={selectedBus}
          stopsKey={stopsKey}
          fitCoordinates={fitCoordinates}
          followSelectedBus={followSelectedBus}
        />

        {onMapClick && <MapClickHandler onMapClick={onMapClick} />}

        {/* Real Road-Following Route Path */}
        {showRoutePath && streetPath && streetPath.length > 1 && (
          <>
            <Polyline
              positions={streetPath}
              pathOptions={{ color: '#1e1b4b', weight: 8, opacity: 0.35, lineCap: 'round', lineJoin: 'round' }}
            />
            <Polyline
              positions={streetPath}
              pathOptions={{ color: '#4f46e5', weight: 5, opacity: 0.9, lineCap: 'round', lineJoin: 'round' }}
            />
          </>
        )}

        {/* User Live GPS Location (Small Blue Human Icon) */}
        {userLocation && Array.isArray(userLocation) && (
          <>
            <Circle
              center={userLocation}
              radius={60}
              pathOptions={{
                color: '#2563eb',
                fillColor: '#3b82f6',
                fillOpacity: 0.05,
                weight: 1,
                opacity: 0.2,
              }}
            />
            <Marker position={userLocation} icon={createUserLocationIcon()}>
              <Popup>
                <div className="p-1.5 min-w-[110px]">
                  <div className="flex items-center gap-1.5 font-bold text-xs text-blue-700">
                    <MapPin className="h-3.5 w-3.5" />
                    <span>You are here</span>
                  </div>
                </div>
              </Popup>
            </Marker>
          </>
        )}

        {/* Draft New Bus Stop Pin */}
        {draftStopLocation && draftStopLocation.latitude && draftStopLocation.longitude && (
          <Marker
            position={[draftStopLocation.latitude, draftStopLocation.longitude]}
            icon={createDraftStopIcon()}
          >
            <Popup>
              <div className="p-1.5 text-xs">
                <div className="font-bold text-rose-600">Marked Bus Stop Location</div>
                <div className="text-[11px] text-slate-600 font-mono mt-0.5">
                  {draftStopLocation.latitude}, {draftStopLocation.longitude}
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {/* Bus Stops Pins */}
        {orderedStops.map((stop, idx) => {
          if (!stop.latitude || !stop.longitude) return null;
          const isSelected = stop.id === selectedStopId;
          const sequence = stop.sequenceNumber || stop.sequence || idx + 1;
          const stopBus = stop.servingBus || defaultAvailableBus;
          const busLabel = stop.busNumber || stopBus?.busNumber || stopBus?.registrationNumber || 'Bus 41';
          const isStopBusConfirmed = isPassengerView
            ? Boolean(confirmedBusId && (!stopBus || confirmedBusId === stopBus.busId))
            : true;

          return (
            <Marker
              key={stop.id || `stop-${idx}`}
              position={[stop.latitude, stop.longitude]}
              icon={createStopIcon({
                sequence,
                isSelected,
                etaMinutes: stop.etaMinutes,
                isPassengerView,
                busLabel,
                showEta: isStopBusConfirmed,
              })}
              eventHandlers={{
                click: () => onSelectStop(stop),
              }}
            >
              <Tooltip direction="top" offset={[0, -20]} opacity={0.95}>
                {isPassengerView ? (
                  <div className="font-semibold text-xs text-slate-800">
                    🚌 Bus {busLabel} &middot; {stop.stopName || stop.name}
                  </div>
                ) : (
                  <div className="font-semibold text-xs text-slate-800">
                    #{sequence} {stop.stopName || stop.name}{' '}
                    <span className="text-slate-500 font-mono text-[10px]">
                      ({stop.stopCode || `STP-${sequence}`})
                    </span>
                  </div>
                )}
              </Tooltip>
              <Popup>
                <div className="p-2 min-w-[230px]">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-2">
                    <span className="font-bold text-sm text-slate-800">
                      {isPassengerView
                        ? stop.stopName || stop.name
                        : `Stop #${sequence}: ${stop.stopName || stop.name}`}
                    </span>
                    <Badge variant="primary" size="sm">
                      {isPassengerView ? `Bus ${busLabel}` : stop.stopCode || `STP-${sequence}`}
                    </Badge>
                  </div>

                  {isPassengerView ? (
                    <div className="space-y-2">
                      {/* Available Bus Card inside Stop Popup */}
                      <div className="rounded-lg bg-slate-50 border border-slate-200 p-2 text-xs">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-indigo-600 mb-0.5">
                          Available Bus on This Stop
                        </div>
                        <div className="font-extrabold text-slate-900 flex items-center justify-between">
                          <span>
                            🚌 Bus {stopBus?.busNumber || busLabel}{' '}
                            {stopBus?.registrationNumber ? `(${stopBus.registrationNumber})` : ''}
                          </span>
                          <span className="text-[10px] font-bold text-emerald-600 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            ONLINE
                          </span>
                        </div>
                        {stopBus?.routeName && (
                          <div className="text-[11px] text-slate-500 mt-0.5">
                            Route {stopBus.routeNumber}: {stopBus.routeName}
                          </div>
                        )}
                      </div>

                      {/* Gate ETA and Next Bus Time until passenger confirms the bus */}
                      {isStopBusConfirmed ? (
                        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2 space-y-1">
                          <div className="flex items-center gap-1 text-xs text-emerald-800 font-extrabold">
                            <Clock className="h-3.5 w-3.5 text-emerald-600" />
                            <span>Live ETA: ~{stop.etaMinutes || 4} mins</span>
                          </div>
                          <div className="text-[11px] text-emerald-700 font-medium">
                            Next Bus Time: {stop.nextBusTime || 'In ~4 mins'}
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-1.5 rounded-lg font-medium">
                            Confirm this bus to view live ETA &amp; next bus arrival time.
                          </div>
                          {onConfirmBus && stopBus && (
                            <button
                              type="button"
                              onClick={() => onConfirmBus(stopBus.busId)}
                              className="w-full rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-1.5 px-3 text-xs shadow-sm transition-colors flex items-center justify-center gap-1.5"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Confirm Bus {stopBus.busNumber}</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  ) : (
                    <>
                      {stop.address && <p className="text-xs text-slate-500 mb-2">{stop.address}</p>}
                      {stop.etaMinutes !== undefined && (
                        <div className="flex items-center gap-1 text-xs text-emerald-600 font-semibold bg-emerald-50 px-2 py-1 rounded-lg">
                          <Clock className="h-3.5 w-3.5" />
                          <span>Next Bus: ~{stop.etaMinutes} mins</span>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Active Fleet Buses */}
        {buses.map((bus) => {
          if (!bus.latitude || !bus.longitude) return null;
          const isSelected = bus.busId === selectedBusId;
          const isConfirmed = confirmedBusId === bus.busId;
          const isStale = bus.stale === true;
          const effectiveSpeed = isStale ? 0 : bus.speed || 0;
          const isMoving = !isStale && effectiveSpeed > 1;

          return (
            <Marker
              key={bus.busId}
              position={[bus.latitude, bus.longitude]}
              icon={createBusIcon(
                isMoving ? bus.heading || 0 : 0,
                isSelected,
                effectiveSpeed,
                bus.busNumber || bus.registrationNumber,
                isStale,
                isConfirmed
              )}
              eventHandlers={{
                click: () => onSelectBus(bus.busId),
              }}
            >
              <Popup className="custom-bus-popup">
                <div className="p-2 min-w-[225px]">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                    <div>
                      <span className="font-extrabold text-sm text-slate-900 block">
                        🚌 Bus {bus.busNumber || bus.registrationNumber || 'Active'}
                      </span>
                      {bus.registrationNumber && (
                        <span className="text-[10px] font-mono text-slate-500">
                          Vehicle: {bus.registrationNumber}
                        </span>
                      )}
                    </div>
                    <Badge variant="success" size="sm">
                      ONLINE
                    </Badge>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    {bus.routeNumber && (
                      <div className="flex items-center gap-2">
                        <Bus className="h-3.5 w-3.5 text-indigo-600" />
                        <span>
                          Route: <strong>{bus.routeNumber} ({bus.routeName || 'Active Line'})</strong>
                        </span>
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <Gauge className="h-3.5 w-3.5 text-slate-400" />
                      <span>
                        Status: <strong>{isMoving ? `${Math.round(effectiveSpeed)} km/h` : 'Online at Stand'}</strong>
                      </span>
                    </div>

                    {isPassengerView && (
                      <div className="pt-2 border-t border-slate-100 mt-2">
                        {isConfirmed ? (
                          <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-2 text-emerald-800 space-y-0.5">
                            <div className="font-bold flex items-center gap-1 text-xs">
                              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                              <span>Bus Confirmed for Your Trip</span>
                            </div>
                            <div className="text-[11px]">
                              ETA: <strong>~{bus.etaMinutes || 4} mins</strong> &middot; Next Bus: <strong>{bus.nextBusTime || 'In 4 mins'}</strong>
                            </div>
                          </div>
                        ) : (
                          onConfirmBus && (
                            <button
                              type="button"
                              onClick={() => onConfirmBus(bus.busId)}
                              className="w-full rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-1.5 px-3 text-xs shadow-sm transition-colors flex items-center justify-center gap-1.5"
                            >
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              <span>Confirm to Ride Bus {bus.busNumber}</span>
                            </button>
                          )
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Floating Map Action Controls */}
      <div className="absolute top-4 right-4 z-[400] flex flex-col gap-2">
        {onLocateMe && (
          <button
            type="button"
            onClick={onLocateMe}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3 py-2 text-xs font-semibold text-slate-700 shadow-md backdrop-blur hover:bg-white hover:text-blue-600 transition-all active:scale-95"
            title="Center on my location"
          >
            <Compass className="h-4 w-4 text-blue-600" />
            <span>My Location</span>
          </button>
        )}
      </div>
    </div>
  );
};

export default LiveFleetMap;
