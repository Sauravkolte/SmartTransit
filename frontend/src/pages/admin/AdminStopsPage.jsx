import React, { useState, useEffect } from 'react';
import { Signpost, Plus, Search, MapPin, CheckCircle2, XCircle, AlertCircle } from 'lucide-react';
import apiClient from '../../api/client';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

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
    hasShelter: true,
    isAccessible: true,
    status: 'ACTIVE',
  });

  const fetchStops = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/admin/stops', {
        params: { page, size: 10, search: search || undefined },
      });
      setStops(res.data?.content || []);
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

  const handleCreateStop = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await apiClient.post('/admin/stops', formData);
      setIsAddModalOpen(false);
      fetchStops();
    } catch (err) {
      setFormError(err.message || 'Failed to create stop');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Bus Stop Management</h1>
          <p className="text-xs text-slate-500 mt-1">Configure passenger pickup points, GPS coordinates & shelter amenities</p>
        </div>
        <Button
          onClick={() => {
            setFormData({
              stopName: '',
              stopCode: '',
              latitude: 19.8762,
              longitude: 75.3433,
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
          Add Bus Stop
        </Button>
      </div>

      {/* Search */}
      <Card>
        <form
          onSubmit={(e) => { e.preventDefault(); setPage(0); fetchStops(); }}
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
          <Button type="submit" variant="secondary" size="sm">Search</Button>
        </form>
      </Card>

      {/* Stops Table */}
      <Card bodyClassName="p-0">
        {loading ? (
          <div className="py-16">
            <LoadingSpinner size="md" label="Loading transit stops..." />
          </div>
        ) : stops.length === 0 ? (
          <div className="p-12 text-center">
            <Signpost className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-semibold text-slate-600">No stops found</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Add a new bus stop to assign along corridors.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Stop Code</th>
                  <th className="px-6 py-3.5">Stop Name</th>
                  <th className="px-6 py-3.5">GPS Coordinates</th>
                  <th className="px-6 py-3.5">Shelter</th>
                  <th className="px-6 py-3.5">Wheelchair Access</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {stops.map((stop) => (
                  <tr key={stop.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-3.5 font-mono font-bold text-slate-700">
                      {stop.stopCode || stop.id.substring(0, 6)}
                    </td>
                    <td className="px-6 py-3.5 font-bold text-slate-800">
                      {stop.stopName}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[11px] text-slate-600">
                      <span className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-slate-400" />
                        {Number(stop.latitude).toFixed(5)}, {Number(stop.longitude).toFixed(5)}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      {stop.hasShelter ? (
                        <span className="flex items-center gap-1 text-emerald-600 font-medium">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Covered
                        </span>
                      ) : (
                        <span className="flex items-center gap-1 text-slate-400">
                          <XCircle className="h-3.5 w-3.5" /> Open
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-3.5">
                      {stop.isAccessible ? (
                        <Badge variant="success" size="sm">Accessible</Badge>
                      ) : (
                        <Badge variant="neutral" size="sm">Standard</Badge>
                      )}
                    </td>
                    <td className="px-6 py-3.5">
                      <Badge variant={stop.status === 'ACTIVE' ? 'success' : 'neutral'} size="sm" dot>
                        {stop.status || 'Active'}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add Stop Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Add Bus Stop">
        {formError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateStop} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Stop Name</label>
              <input
                type="text"
                required
                value={formData.stopName}
                onChange={(e) => setFormData({ ...formData, stopName: e.target.value })}
                placeholder="e.g. Kranti Chowk Station"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Stop Code</label>
              <input
                type="text"
                required
                value={formData.stopCode}
                onChange={(e) => setFormData({ ...formData, stopCode: e.target.value })}
                placeholder="e.g. STP-101"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Latitude</label>
              <input
                type="number"
                step="0.000001"
                required
                value={formData.latitude}
                onChange={(e) => setFormData({ ...formData, latitude: parseFloat(e.target.value) || 0 })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Longitude</label>
              <input
                type="number"
                step="0.000001"
                required
                value={formData.longitude}
                onChange={(e) => setFormData({ ...formData, longitude: parseFloat(e.target.value) || 0 })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex items-center gap-6 pt-1">
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={formData.hasShelter}
                onChange={(e) => setFormData({ ...formData, hasShelter: e.target.checked })}
                className="rounded border-slate-300 text-transit-600 focus:ring-transit-500"
              />
              Has Passenger Shelter
            </label>
            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={formData.isAccessible}
                onChange={(e) => setFormData({ ...formData, isAccessible: e.target.checked })}
                className="rounded border-slate-300 text-transit-600 focus:ring-transit-500"
              />
              Wheelchair Accessible
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={submitting}>Save Stop</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminStopsPage;
