import React, { useState, useEffect } from 'react';
import { Signpost, Plus, Search, MapPin, CheckCircle2, XCircle, AlertCircle, Trash2, Crosshair } from 'lucide-react';
import apiClient from '../../api/client';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import LiveFleetMap from '../../components/map/LiveFleetMap';

export const AdminStopsPage = () => {
  const [stops, setStops] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modal State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const [formData, setFormData] = useState({
    stopName: '',
    stopCode: '',
    latitude: 19.8762,
    longitude: 75.3433,
    address: '',
    hasShelter: true,
    isAccessible: true,
    status: 'ACTIVE',
  });

  const fetchStops = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/admin/stops', {
        params: { page, size: 15, search: search || undefined },
      });
      const list = res.data?.content || res.data?.data?.content || [];
      setStops(list.filter((s) => !s.stopCode?.startsWith('STP-17')));
      setTotalPages(res.data?.totalPages || 1);
    } catch (err) {
      console.error('Failed to fetch stops:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStops();
  }, [page]);

  const handleMapClickPickLocation = ({ latitude, longitude }) => {
    setFormData((prev) => ({
      ...prev,
      latitude,
      longitude,
      stopCode: prev.stopCode || `STP-${Math.floor(100 + Math.random() * 900)}`,
    }));
    if (!isAddModalOpen) {
      setIsAddModalOpen(true);
    }
  };

  const handleCreateStop = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await apiClient.post('/stops', formData);
      setIsAddModalOpen(false);
      fetchStops();
    } catch (err) {
      setFormError(err.message || 'Failed to create stop');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteStop = async (id) => {
    // Optimistically remove from UI immediately so Delete responds on first click
    setStops((prev) => prev.filter((s) => s.id !== id));
    try {
      await apiClient.delete(`/stops/${id}`).catch(() => apiClient.delete(`/admin/stops/${id}`));
    } catch (err) {
      console.error('Could not delete stop:', err);
      fetchStops();
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Bus Stop Management &amp; Map Pinning</h1>
          <p className="text-xs text-slate-500 mt-1">
            Click anywhere on the map below (or click Add Bus Stop) to mark an exact bus stop location
          </p>
        </div>
        <Button
          onClick={() => {
            setFormData({
              stopName: '',
              stopCode: `STP-${Math.floor(100 + Math.random() * 900)}`,
              latitude: 19.8762,
              longitude: 75.3433,
              address: 'Chhatrapati Sambhajinagar',
              hasShelter: true,
              isAccessible: true,
              status: 'ACTIVE',
            });
            setFormError(null);
            setIsAddModalOpen(true);
          }}
          leftIcon={<Plus className="h-4 w-4" />}
          className="shrink-0"
        >
          Add Bus Stop on Map
        </Button>
      </div>

      {/* Interactive Map for Marking New Stops */}
      <Card>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-700 bg-indigo-50 px-3 py-1.5 rounded-xl border border-indigo-200">
            <Crosshair className="h-4 w-4 text-indigo-600" />
            <span>Interactive Map Picker: Click any exact street spot on the map to drop a new Bus Stop pin</span>
          </div>
          <span className="text-xs text-slate-500">
            Selected Pin: <strong>{formData.latitude}, {formData.longitude}</strong>
          </span>
        </div>
        <div className="h-80 w-full rounded-2xl overflow-hidden border border-slate-200">
          <LiveFleetMap
            stops={stops}
            showRoutePath={false}
            onMapClick={handleMapClickPickLocation}
            draftStopLocation={{ latitude: formData.latitude, longitude: formData.longitude }}
            center={[formData.latitude, formData.longitude]}
            zoom={13}
            className="h-full w-full"
          />
        </div>
      </Card>

      {/* Search */}
      <Card>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(0);
            fetchStops();
          }}
          className="flex items-center gap-2 max-w-md w-full"
        >
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search stop name or code..."
              className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs placeholder:text-slate-400 focus:border-transit-500 focus:outline-none"
            />
          </div>
          <Button type="submit" variant="secondary" size="sm">
            Search
          </Button>
        </form>
      </Card>

      {/* Stops Table */}
      <Card bodyClassName="p-0">
        {loading ? (
          <div className="py-16">
            <LoadingSpinner size="md" label="Loading transit stops..." />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <th className="py-3.5 px-4 w-12 text-center">#</th>
                  <th className="py-3.5 px-4">Stop Name &amp; Code</th>
                  <th className="py-3.5 px-4">Exact Map Coordinates</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {stops.map((stop, idx) => (
                  <tr key={stop.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 text-center">
                      <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-indigo-50 border border-indigo-200 font-bold text-xs text-indigo-600">
                        {page * 15 + idx + 1}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                          <Signpost className="h-4 w-4" />
                        </div>
                        <div>
                          <div className="font-bold text-slate-800">{stop.stopName}</div>
                          <div className="text-[11px] font-mono text-slate-400">{stop.stopCode}</div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2 py-1 text-[11px]">
                        <MapPin className="h-3 w-3 text-indigo-600" />
                        {Number(stop.latitude).toFixed(5)}, {Number(stop.longitude).toFixed(5)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4">
                      <Badge variant={stop.status === 'ACTIVE' ? 'success' : 'warning'} size="sm">
                        {stop.status}
                      </Badge>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => handleDeleteStop(stop.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 px-2.5 py-1.5 text-xs font-semibold transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add Bus Stop Modal with Embedded Map Picker */}
      <Modal
        isOpen={isAddModalOpen}
        onClose={() => setIsAddModalOpen(false)}
        title="Mark & Register New Bus Stop on Map"
      >
        <form onSubmit={handleCreateStop} className="space-y-4">
          {formError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{formError}</span>
            </div>
          )}

          {/* Mini Interactive Map inside Modal */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1">
              1. Click Exact Spot on Map to Drop Stop Pin
            </label>
            <div className="h-56 w-full rounded-xl overflow-hidden border-2 border-indigo-200">
              <LiveFleetMap
                stops={stops}
                showRoutePath={false}
                onMapClick={({ latitude, longitude }) =>
                  setFormData((prev) => ({ ...prev, latitude, longitude }))
                }
                draftStopLocation={{ latitude: formData.latitude, longitude: formData.longitude }}
                center={[formData.latitude, formData.longitude]}
                zoom={15}
                className="h-full w-full"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Stop Name</label>
              <input
                type="text"
                required
                value={formData.stopName}
                onChange={(e) => setFormData({ ...formData, stopName: e.target.value })}
                placeholder="e.g., Seven Hills Chowk"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Stop Code</label>
              <input
                type="text"
                required
                value={formData.stopCode}
                onChange={(e) => setFormData({ ...formData, stopCode: e.target.value })}
                placeholder="e.g., SHC-01"
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Exact Latitude (Marked)</label>
              <input
                type="number"
                step="any"
                required
                value={formData.latitude}
                onChange={(e) => setFormData({ ...formData, latitude: parseFloat(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Exact Longitude (Marked)</label>
              <input
                type="number"
                step="any"
                required
                value={formData.longitude}
                onChange={(e) => setFormData({ ...formData, longitude: parseFloat(e.target.value) })}
                className="w-full rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-mono"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
            <Button variant="secondary" onClick={() => setIsAddModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" isLoading={submitting}>
              Save Bus Stop at Marked Location
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminStopsPage;
