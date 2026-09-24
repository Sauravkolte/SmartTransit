import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Bus, Navigation, Gauge, Clock, MapPin, Compass } from 'lucide-react';
import Badge from '../common/Badge';

// Helper component to auto-pan the map when selected bus or user coordinates update
const MapController = ({ selectedBus, userLocation, center, fitCoordinates }) => {
  const map = useMap();

  useEffect(() => {
    if (selectedBus && selectedBus.latitude && selectedBus.longitude) {
      map.panTo([selectedBus.latitude, selectedBus.longitude], { animate: true, duration: 1 });
    }
  }, [selectedBus, map]);

  useEffect(() => {
    if (fitCoordinates && fitCoordinates.length > 0) {
      try {
        const bounds = L.latLngBounds(fitCoordinates);
        map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
      } catch (e) {
        // fallback
      }
    } else if (userLocation) {
      map.setView(userLocation, 14, { animate: true });
    } else if (center) {
      map.setView(center, 13);
    }
  }, [center, userLocation, fitCoordinates, map]);

  return null;
};

// Custom SVG Bus Marker rotated by heading degree
const createBusIcon = (heading = 0, isSelected = false, speed = 0, busNumber = '', isStale = false) => {
  const isMoving = speed > 3 && !isStale;
  let color = isMoving ? '#0284c7' : '#eab308'; // Moving (blue) vs Idle (yellow)
  if (isStale) {
    color = '#94a3b8'; // Offline (gray)
  }
  const pulse = isMoving
    ? '<span class="absolute -top-1 -right-1 flex h-3 w-3"><span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span><span class="relative inline-flex rounded-full h-3 w-3 bg-sky-500"></span></span>'
    : '';

  return L.divIcon({
    className: 'custom-bus-marker',
    html: `
      <div class="relative flex flex-col items-center justify-center">
        <div class="mb-0.5 px-1.5 py-0.5 rounded-full bg-slate-900/90 text-[10px] font-bold text-white shadow whitespace-nowrap">
          ${busNumber || 'Bus'}
        </div>
        <div class="relative flex items-center justify-center">
          <div style="transform: rotate(${heading}deg); transition: transform 0.4s ease-out;" 
               class="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-xl border-2 ${
                 isSelected ? 'border-transit-600 ring-4 ring-transit-400/40' : 'border-slate-300'
               }">
            <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.2 6 18.2 6H5.8C4.8 6 3.9 6.8 3.6 7.8l-1.4 5c-.1.4-.2.8-.2 1.2 0 .4.1.8.2 1.2C2.5 16.3 3 18 3 18h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>
            </svg>
          </div>
          ${pulse}
        </div>
      </div>
    `,
    iconSize: [40, 52],
    iconAnchor: [20, 40],
    popupAnchor: [0, -38],
  });
};

// User Live GPS Location Icon
const createUserLocationIcon = () => {
  return L.divIcon({
    className: 'custom-user-marker',
    html: `
      <div class="relative flex items-center justify-center">
        <div class="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-blue-600 shadow-md border-2 border-white ring-2 ring-blue-500/20">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor" stroke="none">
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

// Bus Stop Marker Icon
const createStopIcon = (sequence = 1, isSelected = false, etaMinutes = undefined) => {
  const etaBadge = etaMinutes !== undefined
    ? `<div class="mt-0.5 px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 text-[10px] font-bold shadow-sm whitespace-nowrap border border-emerald-200">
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

export const LiveFleetMap = ({
  buses = [],
  stops = [],
  userLocation = null,
  selectedBusId = null,
  selectedStopId = null,
  onSelectBus = () => {},
  onSelectStop = () => {},
  onLocateMe = null,
  routePolyline = null,
  center = [19.8762, 75.3433], // Default: transit corridor center
  zoom = 13,
  className = 'h-full w-full',
}) => {
  const selectedBus = buses.find((b) => b.busId === selectedBusId);

  // Compute all coordinates to automatically fit bounds if route stops exist
  const fitCoordinates = React.useMemo(() => {
    const coords = [];
    if (stops && stops.length > 0) {
      stops.forEach((s) => {
        if (s.latitude && s.longitude) coords.push([s.latitude, s.longitude]);
      });
    }
    if (userLocation) {
      coords.push(userLocation);
    }
    return coords.length > 1 ? coords : null;
  }, [stops, userLocation]);

  // Derived polyline points from routeStops if routePolyline not explicitly given
  const polylinePoints = React.useMemo(() => {
    if (routePolyline && routePolyline.length > 1) return routePolyline;
    if (stops && stops.length > 1) {
      return stops
        .filter((s) => s.latitude && s.longitude)
        .sort((a, b) => (a.sequenceNumber || a.sequence || 0) - (b.sequenceNumber || b.sequence || 0))
        .map((s) => [s.latitude, s.longitude]);
    }
    return null;
  }, [routePolyline, stops]);

  return (
    <div className={`relative ${className}`}>
      <MapContainer
        center={userLocation || center}
        zoom={zoom}
        scrollWheelZoom={true}
        className="h-full w-full z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController
          selectedBus={selectedBus}
          userLocation={userLocation}
          center={center}
          fitCoordinates={fitCoordinates}
        />

        {/* Route Corridor Polyline */}
        {polylinePoints && polylinePoints.length > 1 && (
          <>
            <Polyline
              positions={polylinePoints}
              pathOptions={{ color: '#4338ca', weight: 6, opacity: 0.85 }}
            />
            <Polyline
              positions={polylinePoints}
              pathOptions={{ color: '#818cf8', weight: 2, dashArray: '6, 6', opacity: 0.9 }}
            />
          </>
        )}

        {/* User Live GPS Location Marker & Radar Circle */}
        {userLocation && (
          <>
            <Circle
              center={userLocation}
              radius={80}
              pathOptions={{
                color: '#2563eb',
                fillColor: '#3b82f6',
                fillOpacity: 0.05,
                weight: 1,
                opacity: 0.2
              }}
            />
            <Marker position={userLocation} icon={createUserLocationIcon()}>
              <Popup>
                <div className="p-2 min-w-[120px]">
                  <div className="flex items-center gap-1.5 font-bold text-sm text-blue-700">
                    <MapPin className="h-4 w-4" />
                    <span>You are here</span>
                  </div>
                </div>
              </Popup>
            </Marker>
          </>
        )}

        {/* Bus Stops Pins */}
        {stops.map((stop, idx) => {
          if (!stop.latitude || !stop.longitude) return null;
          const isSelected = stop.id === selectedStopId;
          const sequence = stop.sequenceNumber || stop.sequence || idx + 1;

          return (
            <Marker
              key={stop.id || `stop-${idx}`}
              position={[stop.latitude, stop.longitude]}
              icon={createStopIcon(sequence, isSelected, stop.etaMinutes)}
              eventHandlers={{
                click: () => onSelectStop(stop),
              }}
            >
              <Popup>
                <div className="p-2 min-w-[200px]">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-1.5 mb-1.5">
                    <span className="font-bold text-sm text-slate-800">
                      Stop #{sequence}: {stop.stopName || stop.name}
                    </span>
                    <Badge variant="primary" size="sm">
                      {stop.stopCode || `STP-${sequence}`}
                    </Badge>
                  </div>
                  {stop.address && <p className="text-xs text-slate-500 mb-2">{stop.address}</p>}
                  {stop.etaMinutes !== undefined && (
                    <div className="flex items-center gap-1 text-xs text-emerald-600 font-semibold bg-emerald-50 px-2 py-1 rounded-lg">
                      <Clock className="h-3.5 w-3.5" />
                      <span>Next Bus: ~{stop.etaMinutes} mins</span>
                    </div>
                  )}
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Active Moving Buses */}
        {buses.map((bus) => {
          if (!bus.latitude || !bus.longitude) return null;
          const isSelected = bus.busId === selectedBusId;
          const lastUpdate = bus.updatedAt || bus.recordedAt;
          const isStale = lastUpdate ? (Date.now() - new Date(lastUpdate).getTime()) > 5 * 60 * 1000 : false;
          
          return (
            <Marker
              key={bus.busId}
              position={[bus.latitude, bus.longitude]}
              icon={createBusIcon(
                bus.heading || 0,
                isSelected,
                bus.speed || 0,
                bus.busNumber || bus.registrationNumber,
                isStale
              )}
              eventHandlers={{
                click: () => onSelectBus(bus.busId),
              }}
            >
              <Popup className="custom-bus-popup">
                <div className="p-2 min-w-[210px]">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                    <span className="font-bold text-sm text-slate-900">
                      Bus {bus.busNumber || bus.registrationNumber || 'Active'}
                    </span>
                    <Badge variant={isStale ? 'secondary' : (bus.speed > 3 ? 'success' : 'warning')} size="sm">
                      {isStale ? 'Offline' : (bus.speed > 3 ? 'Moving' : 'Stationary')}
                    </Badge>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Gauge className="h-3.5 w-3.5 text-slate-400" />
                      <span>Speed: <strong>{Math.round(bus.speed || 0)} km/h</strong></span>
                    </div>

                    <div className="flex items-center gap-2">
                      <Navigation className="h-3.5 w-3.5 text-slate-400" />
                      <span>Heading: <strong>{Math.round(bus.heading || 0)}&deg;</strong></span>
                    </div>

                    {bus.routeNumber && (
                      <div className="flex items-center gap-2">
                        <Bus className="h-3.5 w-3.5 text-transit-600" />
                        <span>Route: <strong>{bus.routeNumber} ({bus.routeName || 'Active Line'})</strong></span>
                      </div>
                    )}

                    {bus.driverName && (
                      <div className="flex items-center gap-2 text-slate-500">
                        <span className="text-[11px]">Pilot: {bus.driverName}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 text-slate-400 text-[10px] pt-1 border-t border-slate-100 mt-2">
                      <Clock className="h-3 w-3" />
                      <span>Updated: {lastUpdate ? new Date(lastUpdate).toLocaleTimeString() : 'Live'}</span>
                    </div>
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
