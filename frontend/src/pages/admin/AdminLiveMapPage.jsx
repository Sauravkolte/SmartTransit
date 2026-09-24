import React, { useState, useEffect } from 'react';
import { Search, Bus, Gauge, Navigation, Wifi, RefreshCw, AlertTriangle } from 'lucide-react';
import useTrackingStore from '../../store/useTrackingStore';
import apiClient from '../../api/client';
import LiveFleetMap from '../../components/map/LiveFleetMap';
import Badge from '../../components/common/Badge';

export const AdminLiveMapPage = () => {
  const { buses, selectedBusId, setSelectedBusId, isConnected, alerts } = useTrackingStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [initialLoading, setInitialLoading] = useState(true);

  // Fallback initial fetch for buses in case WebSocket hasn't broadcast yet
  useEffect(() => {
    const fetchActiveBuses = async () => {
      try {
        const res = await apiClient.get('/admin/tracking/fleet');
        if (Array.isArray(res.data)) {
          useTrackingStore.getState().updateBatchBusLocations(res.data);
        }
      } catch (e) {
        console.warn('Initial fleet location fetch failed, relying on WebSocket:', e);
      } finally {
        setInitialLoading(false);
      }
    };

    fetchActiveBuses();
  }, []);

  const busList = Object.values(buses);
  const filteredBuses = busList.filter((b) =>
    (b.busNumber || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (b.busId || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
    (b.routeNumber || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const movingCount = busList.filter((b) => !b.stale && (b.speed || 0) > 3).length;
  const idleCount = busList.length - movingCount;
  const activeSpeeds = busList.filter((b) => !b.stale && (b.speed || 0) > 0);
  const avgSpeed = activeSpeeds.length > 0
    ? Math.round(activeSpeeds.reduce((acc, b) => acc + (b.speed || 0), 0) / activeSpeeds.length)
    : 0;

  return (
    <div className="flex flex-col h-[calc(100vh-6.5rem)] space-y-3">
      {/* Top Status Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-sm shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-transit-100 text-transit-700">
            <Bus className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-base font-bold text-slate-800">Live Fleet Command Map</h1>
            <p className="text-[11px] text-slate-500">Continuous telemetry & directional GIS tracking</p>
          </div>
        </div>

        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1.5 font-medium text-slate-600">
            <span className="h-2 w-2 rounded-full bg-sky-500"></span>
            <span>Moving: <strong>{movingCount}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 font-medium text-slate-600">
            <span className="h-2 w-2 rounded-full bg-amber-500"></span>
            <span>Idle: <strong>{idleCount}</strong></span>
          </div>
          <div className="flex items-center gap-1.5 font-medium text-slate-600">
            <Gauge className="h-3.5 w-3.5 text-slate-400" />
            <span>Avg Speed: <strong>{avgSpeed} km/h</strong></span>
          </div>
          <Badge variant={isConnected ? 'success' : 'warning'} size="sm" dot>
            {isConnected ? 'Telemetry Streaming' : 'Connecting...'}
          </Badge>
        </div>
      </div>

      {/* Emergency Alert Banner */}
      {alerts && alerts.length > 0 && (
        <div className="flex items-center justify-between rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs text-rose-800">
          <div className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-rose-600 animate-pulse" />
            <span className="font-semibold">
              {alerts.length} Emergency Alert{alerts.length > 1 ? 's' : ''} Active:
            </span>
            <span>{alerts[0].message || 'Driver panic signal received'}</span>
          </div>
          <span className="font-mono text-[10px] text-rose-600">Check Incident Center</span>
        </div>
      )}

      {/* Map & Roster Container */}
      <div className="flex flex-1 gap-3 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
        {/* Left Side: Bus Roster */}
        <div className="w-80 border-r border-slate-200 flex flex-col shrink-0 bg-slate-50/50">
          <div className="p-3 border-b border-slate-200 bg-white">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search bus # or route..."
                className="w-full rounded-lg border border-slate-200 py-1.5 pl-8 pr-3 text-xs placeholder:text-slate-400 focus:border-transit-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-slate-100 p-2 space-y-1">
            {filteredBuses.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">
                {initialLoading ? 'Loading bus stream...' : 'No buses matching filter'}
              </div>
            ) : (
              filteredBuses.map((bus) => {
                const isSelected = bus.busId === selectedBusId;
                const isStale = Boolean(bus.stale);
                const isMoving = !isStale && (bus.speed || 0) > 3;

                return (
                  <button
                    key={bus.busId}
                    type="button"
                    onClick={() => setSelectedBusId(bus.busId)}
                    className={`w-full text-left p-3 rounded-lg transition-all flex items-center justify-between ${
                      isSelected
                        ? 'bg-transit-50 border border-transit-200 shadow-sm'
                        : 'bg-white hover:bg-slate-100/70 border border-slate-200/60'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <Bus className={`h-3.5 w-3.5 ${isSelected ? 'text-transit-600' : 'text-slate-500'}`} />
                        <span className="font-bold text-xs text-slate-800">
                          {bus.busNumber || `Bus ${bus.busId.substring(0, 6)}`}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                        {isStale ? (
                          <span className="text-slate-400">No active driver session</span>
                        ) : (
                          <>
                            <span>{Math.round(bus.speed || 0)} km/h</span>
                            <span>&middot;</span>
                            <span>{Math.round(bus.heading || 0)}&deg;</span>
                          </>
                        )}
                      </div>
                    </div>

                    <Badge variant={isStale ? 'secondary' : (isMoving ? 'success' : 'warning')} size="sm">
                      {isStale ? 'Offline' : (isMoving ? 'Moving' : 'Stationary')}
                    </Badge>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* Right Side: Leaflet Map */}
        <div className="flex-1 relative">
          <LiveFleetMap
            buses={busList}
            selectedBusId={selectedBusId}
            onSelectBus={(busId) => setSelectedBusId(busId)}
            className="h-full w-full"
          />
        </div>
      </div>
    </div>
  );
};

export default AdminLiveMapPage;
