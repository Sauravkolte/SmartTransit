import React, { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import L from 'leaflet';
import { Bus, Navigation, Gauge, Clock } from 'lucide-react';
import Badge from '../common/Badge';

// Helper component to auto-pan the map when selected bus coordinates update
const MapController = ({ selectedBus, center }) => {
  const map = useMap();

  useEffect(() => {
    if (selectedBus && selectedBus.latitude && selectedBus.longitude) {
      map.panTo([selectedBus.latitude, selectedBus.longitude], { animate: true, duration: 1 });
    }
  }, [selectedBus, map]);

  useEffect(() => {
    if (!selectedBus && center) {
      map.setView(center, 13);
    }
  }, [center, selectedBus, map]);

  return null;
};

// Custom SVG Bus Marker rotated by heading degree
const createBusIcon = (heading = 0, isSelected = false, speed = 0) => {
  const color = speed > 5 ? '#0284c7' : '#eab308'; // Moving (blue) vs Idle (yellow)
  const pulse = speed > 5 ? '<span class="absolute -top-1 -right-1 flex h-2.5 w-2.5"><span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75"></span><span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-sky-500"></span></span>' : '';

  return L.divIcon({
    className: 'custom-bus-marker',
    html: `
      <div class="relative flex items-center justify-center">
        <div style="transform: rotate(${heading}deg); transition: transform 0.5s ease-out;" 
             class="flex h-9 w-9 items-center justify-center rounded-full bg-white shadow-lg border-2 ${isSelected ? 'border-transit-600 ring-4 ring-transit-400/40' : 'border-slate-300'}">
          <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <path d="M8 6v6"/><path d="M15 6v6"/><path d="M2 12h19.6"/><path d="M18 18h3s.5-1.7.8-2.8c.1-.4.2-.8.2-1.2 0-.4-.1-.8-.2-1.2l-1.4-5C20.1 6.8 19.2 6 18.2 6H5.8C4.8 6 3.9 6.8 3.6 7.8l-1.4 5c-.1.4-.2.8-.2 1.2 0 .4.1.8.2 1.2C2.5 16.3 3 18 3 18h3"/><circle cx="7" cy="18" r="2"/><path d="M9 18h5"/><circle cx="16" cy="18" r="2"/>
          </svg>
        </div>
        ${pulse}
      </div>
    `,
    iconSize: [36, 36],
    iconAnchor: [18, 18],
    popupAnchor: [0, -20],
  });
};

export const LiveFleetMap = ({
  buses = [],
  selectedBusId = null,
  onSelectBus = () => {},
  center = [19.8762, 75.3433], // Default: Aurangabad / SmartTransit region
  zoom = 13,
  className = 'h-full w-full',
}) => {
  const selectedBus = buses.find((b) => b.busId === selectedBusId);

  return (
    <div className={`relative ${className}`}>
      <MapContainer
        center={center}
        zoom={zoom}
        scrollWheelZoom={true}
        className="h-full w-full rounded-xl z-0"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapController selectedBus={selectedBus} center={center} />

        {buses.map((bus) => {
          if (!bus.latitude || !bus.longitude) return null;
          const isSelected = bus.busId === selectedBusId;

          return (
            <Marker
              key={bus.busId}
              position={[bus.latitude, bus.longitude]}
              icon={createBusIcon(bus.heading || 0, isSelected, bus.speed || 0)}
              eventHandlers={{
                click: () => onSelectBus(bus.busId),
              }}
            >
              <Popup className="custom-bus-popup">
                <div className="p-1 min-w-[200px]">
                  <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-2">
                    <span className="font-bold text-sm text-slate-800">
                      Bus {bus.busNumber || bus.busId.substring(0, 8)}
                    </span>
                    <Badge variant={bus.speed > 5 ? 'success' : 'warning'} size="sm">
                      {bus.speed > 5 ? 'Moving' : 'Idle'}
                    </Badge>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <Gauge className="h-3.5 w-3.5 text-slate-400" />
                      <span>Speed: <strong>{Math.round(bus.speed || 0)} km/h</strong></span>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <Navigation className="h-3.5 w-3.5 text-slate-400" />
                      <span>Heading: <strong>{Math.round(bus.heading || 0)}&deg;</strong></span>
                    </div>

                    {bus.routeNumber && (
                      <div className="flex items-center gap-1.5">
                        <Bus className="h-3.5 w-3.5 text-transit-600" />
                        <span>Route: <strong>{bus.routeNumber}</strong></span>
                      </div>
                    )}

                    <div className="flex items-center gap-1.5 text-slate-400 text-[10px] pt-1">
                      <Clock className="h-3 w-3" />
                      <span>Ping: {bus.updatedAt ? new Date(bus.updatedAt).toLocaleTimeString() : 'Just now'}</span>
                    </div>
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};

export default LiveFleetMap;
