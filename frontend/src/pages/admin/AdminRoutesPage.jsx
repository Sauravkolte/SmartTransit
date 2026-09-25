import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Navigation, Plus, Search, MapPin, Clock, ArrowRight, Eye, AlertCircle, X, Check, Trash2 } from 'lucide-react';
import apiClient from '../../api/client';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export const AdminRoutesPage = () => {
  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modals & Details
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [routeDetail, setRouteDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  // Route Creation Map State
  const [activeStops, setActiveStops] = useState([]);
  const [selectedStops, setSelectedStops] = useState([]);

  // Form State
  const [formData, setFormData] = useState({
    routeNumber: '',
    routeName: '',
    source: '',
    destination: '',
    color: '#3b82f6',
    estimatedDurationMinutes: 45,
    status: 'ACTIVE',
  });

  const COLORS = [
    { label: 'Blue', value: '#3b82f6' },
    { label: 'Green', value: '#22c55e' },
    { label: 'Purple', value: '#a855f7' },
    { label: 'Orange', value: '#f97316' },
    { label: 'Red', value: '#ef4444' },
    { label: 'Teal', value: '#14b8a6' },
  ];

  const fetchRoutes = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/admin/routes', {
        params: { page, size: 10, search: search || undefined },
      });
      setRoutes(res.data?.content || []);
      setTotalPages(res.data?.totalPages || 1);
    } catch (err) {
      console.error('Failed to fetch routes:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRoutes();
  }, [page]);

  useEffect(() => {
    if (isAddModalOpen) {
      // Fetch available stops for the map
      apiClient.get('/stops/active')
        .then(res => setActiveStops(res.data || []))
        .catch(() => {
          // Fallback if /stops/active isn't available
          apiClient.get('/stops')
            .then(res2 => {
              const allStops = res2.data?.content || res2.data || [];
              setActiveStops(allStops);
            })
            .catch(err => console.error("Could not fetch stops", err));
        });
    } else {
      setSelectedStops([]);
    }
  }, [isAddModalOpen]);

  useEffect(() => {
    if (selectedStops.length > 0) {
      setFormData(prev => ({
        ...prev,
        source: selectedStops[0].stopName || selectedStops[0].name || '',
        destination: selectedStops[selectedStops.length - 1].stopName || selectedStops[selectedStops.length - 1].name || ''
      }));
    } else {
      setFormData(prev => ({
        ...prev,
        source: '',
        destination: ''
      }));
    }
  }, [selectedStops]);

  const handleOpenDetail = async (route) => {
    setSelectedRoute(route);
    setDetailLoading(true);
    try {
      const res = await apiClient.get(`/routes/${route.id}/details`);
      setRouteDetail(res.data);
    } catch (err) {
      console.error('Failed to fetch route detail', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleDeleteRoute = async (id) => {
    if (!window.confirm('Are you sure you want to delete this route?')) return;
    const previous = [...routes];
    setRoutes(prev => prev.filter(r => r.id !== id));
    try {
      await apiClient.delete(`/admin/routes/${id}`);
    } catch(e) {
      setRoutes(previous);
      console.error('Failed to delete route:', e);
      fetchRoutes();
    }
  };

  const handleCreateRoute = async (e) => {
    e.preventDefault();
    if (selectedStops.length < 2) {
      setFormError('Please select at least 2 stops to form a valid route.');
      return;
    }
    setSubmitting(true);
    setFormError(null);
    try {
      const routeRes = await apiClient.post('/admin/routes', formData);
      const newRouteId = routeRes.data?.id || routeRes.data;

      // Post stops sequence
      for (let i = 0; i < selectedStops.length; i++) {
        const stop = selectedStops[i];
        await apiClient.post('/admin/route-stops', {
          routeId: newRouteId,
          stopId: stop.id,
          sequenceNumber: i + 1,
          distanceFromStartKm: 0,
          estimatedTimeFromStartMin: 0
        });
      }

      setIsAddModalOpen(false);
      fetchRoutes();
    } catch (err) {
      setFormError(err.message || 'Failed to create route');
    } finally {
      setSubmitting(false);
    }
  };

  const getStopName = (stop) => stop.stopName || stop.name || 'Unknown Stop';
  const getStopLat = (stop) => stop.latitude || stop.lat;
  const getStopLng = (stop) => stop.longitude || stop.lng;

  const handleStopClick = (stop) => {
    if (!selectedStops.find(s => s.id === stop.id)) {
      setSelectedStops([...selectedStops, stop]);
    }
  };

  const removeLastStop = () => {
    setSelectedStops(prev => prev.slice(0, -1));
  };

  const clearStops = () => {
    setSelectedStops([]);
  };

  const removeStopAtIndex = (index) => {
    setSelectedStops(prev => prev.filter((_, i) => i !== index));
  };

  const unselectedIcon = (name) => L.divIcon({
    className: 'custom-div-icon',
    html: `<div style="background-color: white; border: 2px solid #94a3b8; border-radius: 50%; width: 16px; height: 16px; display: flex; align-items: center; justify-content: center;"><span style="position: absolute; top: 16px; font-size: 10px; font-weight: 600; text-shadow: 1px 1px 0 #fff, -1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff; color: #475569; white-space: nowrap;">${name}</span></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });

  const selectedIcon = (seq, name) => L.divIcon({
    className: 'custom-div-icon',
    html: `<div style="background-color: #22c55e; color: white; border: 2px solid #16a34a; border-radius: 50%; width: 22px; height: 22px; display: flex; align-items: center; justify-content: center; font-weight: bold; font-size: 11px;">${seq}<span style="position: absolute; top: 22px; font-size: 10px; color: #166534; font-weight: bold; white-space: nowrap; text-shadow: 1px 1px 0 #fff, -1px -1px 0 #fff, 1px -1px 0 #fff, -1px 1px 0 #fff;">${name}</span></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  });

  const mapCenter = [19.8762, 75.3433];
  const polylinePositions = selectedStops
    .filter(s => getStopLat(s) && getStopLng(s))
    .map(s => [getStopLat(s), getStopLng(s)]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Route Management</h1>
          <p className="text-xs text-slate-500 mt-1">Design transit corridors, origin-destination paths, and stop sequences</p>
        </div>
        <Button
          onClick={() => {
            setFormData({
              routeNumber: '',
              routeName: '',
              source: '',
              destination: '',
              color: '#3b82f6',
              estimatedDurationMinutes: 45,
              status: 'ACTIVE',
            });
            setSelectedStops([]);
            setFormError(null);
            setIsAddModalOpen(true);
          }}
          leftIcon={<Plus className="h-4 w-4" />}
          className="shrink-0"
        >
          Create Route
        </Button>
      </div>

      {/* Search */}
      <Card>
        <form
          onSubmit={(e) => { e.preventDefault(); setPage(0); fetchRoutes(); }}
          className="flex items-center gap-2 max-w-md w-full"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search route number, name, origin..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs placeholder:text-slate-400 focus:border-transit-500 focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">Search</Button>
        </form>
      </Card>

      {/* Routes Table */}
      <Card bodyClassName="p-0">
        {loading ? (
          <div className="py-16">
            <LoadingSpinner size="md" label="Loading routes..." />
          </div>
        ) : routes.length === 0 ? (
          <div className="p-12 text-center">
            <Navigation className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-semibold text-slate-600">No transit routes found</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Create your first transit corridor line.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Route #</th>
                  <th className="px-6 py-3.5">Corridor Name</th>
                  <th className="px-6 py-3.5">Source &rarr; Destination</th>
                  <th className="px-6 py-3.5">Est. Duration</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {routes.map((route) => (
                  <tr key={route.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-2">
                        <div 
                          className="w-2.5 h-2.5 rounded-full" 
                          style={{ backgroundColor: route.color || '#3b82f6' }}
                        />
                        <span className="inline-flex items-center justify-center rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-800 border border-slate-200">
                          {route.routeNumber}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 font-bold text-slate-800">
                      {route.routeName}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      <div className="flex items-center gap-1.5 font-medium">
                        <span>{route.source}</span>
                        <ArrowRight className="h-3 w-3 text-slate-400" />
                        <span>{route.destination}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {route.estimatedDurationMinutes ? `${route.estimatedDurationMinutes} mins` : '—'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge variant={route.status === 'ACTIVE' ? 'success' : 'neutral'} size="sm" dot>
                        {route.status || 'Active'}
                      </Badge>
                    </td>
                    <td className="px-6 py-3.5 text-right space-x-2">
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(route)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Sequence
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRoute(route.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-2.5 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Stop Sequence Drawer / Modal */}
      <Modal
        isOpen={!!selectedRoute}
        onClose={() => { setSelectedRoute(null); setRouteDetail(null); }}
        title={`Route ${selectedRoute?.routeNumber} - Stop Sequence`}
        maxWidth="max-w-xl"
      >
        {detailLoading ? (
          <div className="py-8">
            <LoadingSpinner size="md" label="Loading stop sequence..." />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 flex items-center justify-between border border-slate-100">
              <div>
                <strong>Corridor:</strong> {selectedRoute?.source} &rarr; {selectedRoute?.destination}
              </div>
              <Badge variant="primary" size="sm">
                {routeDetail?.stops?.length || 0} Scheduled Stops
              </Badge>
            </div>

            <div className="relative border-l-2 border-transit-200 ml-4 pl-4 space-y-4 py-2">
              {routeDetail?.stops && routeDetail.stops.length > 0 ? (
                routeDetail.stops.map((stop, index) => (
                  <div key={stop.stopId || index} className="relative">
                    <span className="absolute -left-[25px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-transit-600 text-[9px] font-bold text-white">
                      {stop.stopSequence || index + 1}
                    </span>
                    <div className="text-xs font-bold text-slate-800">{stop.stopName || 'Unknown Stop'}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      Distance from start: {stop.distanceFromStartKm ? `${Number(stop.distanceFromStartKm).toFixed(2)} km` : '0.0 km'}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-400">No stops assigned to this route yet.</div>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Create Route Modal */}
      <Modal 
        isOpen={isAddModalOpen} 
        onClose={() => setIsAddModalOpen(false)} 
        title="Create Transit Route"
        maxWidth="max-w-3xl"
      >
        {formError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateRoute} className="space-y-6">
          {/* Step 1: Basic Info */}
          <div className="space-y-4 bg-slate-50 p-4 rounded-xl border border-slate-100">
            <h3 className="text-sm font-bold text-slate-800 mb-2">Step 1: Basic Information</h3>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Route Number</label>
                <input
                  type="text"
                  required
                  value={formData.routeNumber}
                  onChange={(e) => setFormData({ ...formData, routeNumber: e.target.value })}
                  placeholder="e.g. 101-A"
                  className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Route Name</label>
                <input
                  type="text"
                  required
                  value={formData.routeName}
                  onChange={(e) => setFormData({ ...formData, routeName: e.target.value })}
                  placeholder="Central Railway to Airport"
                  className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Source (Auto-filled from map)</label>
                <input
                  type="text"
                  required
                  readOnly
                  value={formData.source}
                  placeholder="Origin"
                  className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs bg-slate-100 text-slate-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Destination (Auto-filled from map)</label>
                <input
                  type="text"
                  required
                  readOnly
                  value={formData.destination}
                  placeholder="Destination"
                  className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs bg-slate-100 text-slate-600 focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Est. Duration (mins)</label>
                <input
                  type="number"
                  required
                  value={formData.estimatedDurationMinutes}
                  onChange={(e) => setFormData({ ...formData, estimatedDurationMinutes: parseInt(e.target.value) || 0 })}
                  className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
                >
                  <option value="ACTIVE">ACTIVE</option>
                  <option value="INACTIVE">INACTIVE</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Route Color</label>
                <div className="flex items-center gap-1.5 mt-1">
                  {COLORS.map((c) => (
                    <button
                      key={c.value}
                      type="button"
                      onClick={() => setFormData({ ...formData, color: c.value })}
                      className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                        formData.color === c.value ? 'border-slate-800 scale-110' : 'border-transparent hover:scale-110'
                      }`}
                      style={{ backgroundColor: c.value }}
                      title={c.label}
                    >
                      {formData.color === c.value && <Check className="w-3 h-3 text-white" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Step 2: Map Stop Selection */}
          <div className="space-y-4">
            <h3 className="text-sm font-bold text-slate-800">Step 2: Define Stop Sequence on Map</h3>
            <p className="text-xs text-slate-500 -mt-3">Click on available stops to add them to your route sequence in order.</p>
            
            <div className="h-[300px] w-full rounded-xl overflow-hidden border border-slate-300 shadow-sm relative z-0">
              <MapContainer 
                key={`map-${isAddModalOpen ? 'open' : 'closed'}`} // Force remount when modal opens
                center={mapCenter} 
                zoom={13} 
                style={{ height: '100%', width: '100%' }}
              >
                <TileLayer
                  url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
                  attribution='&copy; <a href="https://carto.com/">Carto</a>'
                />
                
                {activeStops.map(stop => {
                  const lat = getStopLat(stop);
                  const lng = getStopLng(stop);
                  if (!lat || !lng) return null;

                  const seqIndex = selectedStops.findIndex(s => s.id === stop.id);
                  const isSelected = seqIndex !== -1;

                  return (
                    <Marker 
                      key={stop.id} 
                      position={[lat, lng]}
                      icon={isSelected ? selectedIcon(seqIndex + 1, getStopName(stop)) : unselectedIcon(getStopName(stop))}
                      eventHandlers={{
                        click: () => handleStopClick(stop),
                      }}
                    >
                      <Popup className="text-xs">
                        <strong>{getStopName(stop)}</strong>
                        <br />
                        {isSelected ? `Stop #${seqIndex + 1} in sequence` : 'Click to add to route'}
                      </Popup>
                    </Marker>
                  );
                })}

                {selectedStops.length > 1 && (
                  <Polyline 
                    positions={polylinePositions}
                    pathOptions={{ color: formData.color, weight: 3, opacity: 0.8 }} 
                  />
                )}
              </MapContainer>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl border border-slate-200">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-transit-600" />
                  Selected Stop Sequence
                </h4>
                <div className="flex gap-2">
                  <Button 
                    type="button" 
                    variant="secondary" 
                    size="sm" 
                    onClick={removeLastStop}
                    disabled={selectedStops.length === 0}
                    className="h-7 text-[10px] py-0 px-2"
                  >
                    Remove Last
                  </Button>
                  <Button 
                    type="button" 
                    variant="danger" 
                    size="sm" 
                    onClick={clearStops}
                    disabled={selectedStops.length === 0}
                    className="h-7 text-[10px] py-0 px-2"
                  >
                    Clear All
                  </Button>
                </div>
              </div>

              {selectedStops.length === 0 ? (
                <div className="text-center py-4 text-xs text-slate-400 italic">
                  No stops selected yet. Click stops on the map to add them.
                </div>
              ) : (
                <div className="space-y-2 max-h-[150px] overflow-y-auto pr-2">
                  {selectedStops.map((stop, i) => (
                    <div key={stop.id + '-' + i} className="flex items-center justify-between bg-white px-3 py-2 rounded-lg border border-slate-200 shadow-sm">
                      <div className="flex items-center gap-2">
                        <span className="flex items-center justify-center w-5 h-5 rounded-full bg-transit-100 text-transit-700 text-[10px] font-bold">
                          {i + 1}
                        </span>
                        <span className="text-xs font-semibold text-slate-700">{getStopName(stop)}</span>
                      </div>
                      <button 
                        type="button" 
                        onClick={() => removeStopAtIndex(i)}
                        className="text-slate-400 hover:text-rose-500 transition-colors"
                        title="Remove stop"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
            <Button type="button" variant="secondary" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
            <Button type="submit" isLoading={submitting}>Create Route & Sequence</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminRoutesPage;
