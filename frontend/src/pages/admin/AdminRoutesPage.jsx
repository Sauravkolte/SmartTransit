import React, { useState, useEffect } from 'react';
import { Navigation, Plus, Search, MapPin, Clock, ArrowRight, Eye, AlertCircle } from 'lucide-react';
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

  // Form State
  const [formData, setFormData] = useState({
    routeNumber: '',
    routeName: '',
    source: '',
    destination: '',
    totalDistanceKm: 15.0,
    estimatedDurationMinutes: 45,
    status: 'ACTIVE',
  });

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

  const handleCreateRoute = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await apiClient.post('/admin/routes', formData);
      setIsAddModalOpen(false);
      fetchRoutes();
    } catch (err) {
      setFormError(err.message || 'Failed to create route');
    } finally {
      setSubmitting(false);
    }
  };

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
              totalDistanceKm: 15.0,
              estimatedDurationMinutes: 45,
              status: 'ACTIVE',
            });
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
                  <th className="px-6 py-3.5">Distance</th>
                  <th className="px-6 py-3.5">Est. Duration</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Stops</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {routes.map((route) => (
                  <tr key={route.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-3.5">
                      <span className="inline-flex items-center justify-center rounded-lg bg-transit-100 px-2.5 py-1 font-bold text-transit-800">
                        {route.routeNumber}
                      </span>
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
                      {route.totalDistanceKm ? `${Number(route.totalDistanceKm).toFixed(1)} km` : '—'}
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
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenDetail(route)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Sequence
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
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 flex items-center justify-between">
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
                    <div className="text-xs font-bold text-slate-800">{stop.stopName}</div>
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
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Create Transit Route">
        {formError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateRoute} className="space-y-4">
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Corridor Name</label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Source / Origin</label>
              <input
                type="text"
                required
                value={formData.source}
                onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                placeholder="Railway Station"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Destination</label>
              <input
                type="text"
                required
                value={formData.destination}
                onChange={(e) => setFormData({ ...formData, destination: e.target.value })}
                placeholder="Airport Terminal"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Distance (km)</label>
              <input
                type="number"
                step="0.1"
                required
                value={formData.totalDistanceKm}
                onChange={(e) => setFormData({ ...formData, totalDistanceKm: parseFloat(e.target.value) || 0 })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Est. Duration (minutes)</label>
              <input
                type="number"
                required
                value={formData.estimatedDurationMinutes}
                onChange={(e) => setFormData({ ...formData, estimatedDurationMinutes: parseInt(e.target.value) || 0 })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={submitting}>Create Route</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminRoutesPage;
