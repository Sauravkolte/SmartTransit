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
import { Bus, Navigation, Gauge, Clock, MapPin, Compass } from 'lucide-react';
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
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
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

// Chalo-style clean circular Blue Bus Marker for Passenger View, or standard Bus Marker for Admin/Driver
const createBusIcon = (heading = 0, isSelected = false, speed = 0, busNumber = '', isStale = false, isPassengerView = false) => {
  if (isPassengerView) {
    return L.divIcon({
      className: 'custom-chalo-bus-marker',
      html: `
        <div class="relative flex flex-col items-center justify-center group cursor-pointer">
          <div class="mb-1 px-2 py-0.5 rounded-full bg-slate-900 text-white text-[10px] font-extrabold shadow-md whitespace-nowrap border border-white/20">
            Bus ${busNumber || '41'}
          </div>
          <div class="relative flex items-center justify-center">
            <div class="flex h-10 w-10 items-center justify-center rounded-full bg-sky-500 text-white shadow-xl border-2 border-white ${
              isSelected ? 'ring-4 ring-sky-400/50 scale-110' : ''
            } transition-transform">
              <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <rect width="16" height="16" x="4" y="3" rx="2"/>
                <path d="M4 11h16"/>
                <path d="M12 3v8"/>
                <path d="m8 19-2 3"/>
                <path d="m18 22-2-3"/>
                <path d="M8 15h.01"/>
                <path d="M16 15h.01"/>
              </svg>
            </div>
          </div>
        </div>
      `,
      iconSize: [56, 56],
      iconAnchor: [28, 38],
      popupAnchor: [0, -36],
    });
  }

  const isMoving = speed > 1 && !isStale;
  let color = isMoving ? '#0284c7' : '#d97706';
  if (isStale) {
    color = '#64748b';
  }
  const pulse = !isStale
    ? '<span class="absolute -top-1 -right-1 flex h-3 w-3"><span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span><span class="relative inline-flex rounded-full h-3 w-3 bg-sky-500"></span></span>'
    : '';

  return L.divIcon({
    className: 'custom-bus-marker',
    html: `
      <div class="relative flex flex-col items-center justify-center">
        <div class="mb-0.5 px-2 py-0.5 rounded-full bg-slate-900/95 text-[10px] font-extrabold text-white shadow-md whitespace-nowrap">
          ${busNumber || 'Bus'} ${isMoving ? `· ${Math.round(speed)} km/h` : ''}
        </div>
        <div class="relative flex items-center justify-center">
          <div style="transform: rotate(${heading}deg); transition: transform 0.5s ease-out;" 
               class="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-xl border-2 ${
                 isSelected ? 'border-indigo-600 ring-4 ring-indigo-400/40' : 'border-slate-300'
               }">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.2 6 18.2 6H5.8C4.8 6 3.9 6.8 3.6 7.8l-1.4 5c-.1.4-.2.8-.2 1.2 0 .4.1.8.2 1.2C2.5 16.3 3 18 3 18h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>
            </svg>
          </div>
          ${pulse}
        </div>
      </div>
    `,
    iconSize: [60, 54],
    iconAnchor: [30, 42],
    popupAnchor: [0, -38],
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
// - In Passenger View (Chalo style): Clean small white circle with dark border (o), NO bus number or stop number inside!
//   If `showCallout` is true (e.g. for the active/approaching stop), renders the Chalo speech bubble `📶 3 Min` above the dot.
// - In Admin/Driver View: Numbered circle (1, 2, 3...)
const createStopIcon = ({
  sequence = 1,
  isSelected = false,
  etaMinutes = undefined,
  isPassengerView = false,
  showCallout = false,
}) => {
  if (isPassengerView) {
    const calloutBubble =
      showCallout && etaMinutes !== undefined
        ? `
          <div class="mb-1.5 relative bg-white rounded-xl px-3 py-1.5 shadow-xl border border-slate-200 flex items-center gap-1.5 whitespace-nowrap">
            <svg class="w-4 h-4 text-sky-600 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M2 20h.01"/><path d="M7 20v-4"/><path d="M12 20v-8"/><path d="M17 20V8"/>
            </svg>
            <span class="text-sky-600 font-extrabold text-xs tracking-tight">${etaMinutes} Min</span>
            <div class="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 bg-white border-r border-b border-slate-200 rotate-45"></div>
          </div>
        `
        : '';

    return L.divIcon({
      className: 'custom-chalo-stop-dot',
      html: `
        <div class="flex flex-col items-center justify-end">
          ${calloutBubble}
          <div class="h-3.5 w-3.5 rounded-full bg-white border-[3px] ${
            isSelected || showCallout ? 'border-sky-600 scale-125 ring-4 ring-sky-500/25' : 'border-slate-900'
          } shadow-sm transition-transform"></div>
        </div>
      `,
      iconSize: [80, showCallout ? 54 : 18],
      iconAnchor: [40, showCallout ? 47 : 9],
      popupAnchor: [0, showCallout ? -45 : -10],
    });
  }

  const etaBadge =
    etaMinutes !== undefined
      ? `<div class="mt-0.5 px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold shadow-sm whitespace-nowrap border border-emerald-200">
           ~${etaMinutes}m
         </div>`
      : '';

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
  calloutStopId = null,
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
    if (orderedStops.length > 1 && showRoutePath) {
      return orderedStops.map((s) => [s.latitude, s.longitude]);
    }
    return null;
  }, [orderedStops, showRoutePath]);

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

        {/* Chalo-Style Route Path (Dark outer casing + crisp inner path) */}
        {showRoutePath && streetPath && streetPath.length > 1 && (
          <>
            <Polyline
              positions={streetPath}
              pathOptions={{
                color: '#0f172a',
                weight: isPassengerView ? 7 : 8,
                opacity: isPassengerView ? 0.9 : 0.35,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            <Polyline
              positions={streetPath}
              pathOptions={{
                color: isPassengerView ? '#38bdf8' : '#4f46e5',
                weight: isPassengerView ? 3 : 5,
                opacity: 0.95,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
          </>
        )}

        {/* User Live GPS Location */}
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
          const showCallout = isPassengerView && (stop.id === calloutStopId || isSelected) && Boolean(selectedBusId);

          return (
            <Marker
              key={stop.id || `stop-${idx}`}
              position={[stop.latitude, stop.longitude]}
              icon={createStopIcon({
                sequence,
                isSelected,
                etaMinutes: stop.etaMinutes,
                isPassengerView,
                showCallout,
              })}
              eventHandlers={{
                click: () => onSelectStop(stop),
              }}
            >
              <Tooltip direction="top" offset={[0, -12]} opacity={0.95}>
                <div className="font-bold text-xs text-slate-800">
                  {isPassengerView ? stop.stopName || stop.name : `#${sequence} ${stop.stopName || stop.name}`}
                </div>
              </Tooltip>
            </Marker>
          );
        })}

        {/* Active Online Buses */}
        {buses.map((bus) => {
          if (!bus.latitude || !bus.longitude) return null;
          const isSelected = bus.busId === selectedBusId;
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
                isPassengerView
              )}
              eventHandlers={{
                click: () => onSelectBus(bus.busId),
              }}
            >
              {!isPassengerView && (
                <Popup className="custom-bus-popup">
                  <div className="p-2 min-w-[210px]">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                      <span className="font-extrabold text-sm text-slate-900">
                        Bus {bus.busNumber || bus.registrationNumber || 'Active'}
                      </span>
                      <Badge variant="success" size="sm">
                        ONLINE
                      </Badge>
                    </div>
                    <div className="space-y-1 text-xs text-slate-600">
                      <div>Route: <strong>{bus.routeNumber} ({bus.routeName})</strong></div>
                      <div>Speed: <strong>{Math.round(effectiveSpeed)} km/h</strong></div>
                    </div>
                  </div>
                </Popup>
              )}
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
