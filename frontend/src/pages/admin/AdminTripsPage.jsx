import React, { useState, useEffect } from 'react';
import { CalendarDays, Plus, Search, Bus, Users, Navigation, Clock, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import apiClient from '../../api/client';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const TRIP_STATUSES = ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

export const AdminTripsPage = () => {
  const [trips, setTrips] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modal & Selection data
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [routes, setRoutes] = useState([]);
  const [buses, setBuses] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const [formData, setFormData] = useState({
    routeId: '',
    busId: '',
    driverId: '',
    scheduledStartTime: '',
    scheduledEndTime: '',
  });

  const fetchTrips = async () => {
    try {
      setLoading(true);
      const params = { page, size: 10 };
      if (statusFilter) params.status = statusFilter;

      const res = await apiClient.get('/admin/trips', { params });
      setTrips(res.data?.content || []);
      setTotalPages(res.data?.totalPages || 1);
    } catch (err) {
      console.error('Failed to fetch trips:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTrips();
  }, [page, statusFilter]);

  const handleOpenAdd = async () => {
    setFormError(null);
    try {
      const [routesRes, busesRes, driversRes] = await Promise.all([
        apiClient.get('/admin/routes', { params: { size: 50 } }),
        apiClient.get('/admin/buses', { params: { size: 50, status: 'ACTIVE' } }),
        apiClient.get('/admin/drivers', { params: { size: 50, status: 'AVAILABLE' } }),
      ]);

      setRoutes(routesRes.data?.content || []);
      setBuses(busesRes.data?.content || []);
      setDrivers(driversRes.data?.content || []);

      const now = new Date();
      const inOneHour = new Date(now.getTime() + 60 * 60 * 1000);
      const inTwoHours = new Date(now.getTime() + 120 * 60 * 1000);

      setFormData({
        routeId: routesRes.data?.content?.[0]?.id || '',
        busId: busesRes.data?.content?.[0]?.id || '',
        driverId: driversRes.data?.content?.[0]?.id || '',
        scheduledStartTime: inOneHour.toISOString().slice(0, 16),
        scheduledEndTime: inTwoHours.toISOString().slice(0, 16),
      });

      setIsAddModalOpen(true);
    } catch (e) {
      console.error('Error loading options for trip creation', e);
    }
  };

  const handleCreateTrip = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await apiClient.post('/admin/trips', {
        routeId: formData.routeId,
        busId: formData.busId,
        driverId: formData.driverId,
        scheduledStartTime: formData.scheduledStartTime + ':00',
        scheduledEndTime: formData.scheduledEndTime + ':00',
      });
      setIsAddModalOpen(false);
      fetchTrips();
    } catch (err) {
      setFormError(err.message || 'Failed to dispatch trip');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateStatus = async (tripId, nextStatus) => {
    try {
      await apiClient.patch(`/admin/trips/${tripId}/status`, { status: nextStatus });
      fetchTrips();
    } catch (err) {
      console.error('Failed to update trip status', err);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'IN_PROGRESS':
        return <Badge variant="primary" size="sm" dot>Live In Progress</Badge>;
      case 'COMPLETED':
        return <Badge variant="success" size="sm">Completed</Badge>;
      case 'CANCELLED':
        return <Badge variant="danger" size="sm">Cancelled</Badge>;
      default:
        return <Badge variant="warning" size="sm">Scheduled</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Trip Dispatcher & Schedules</h1>
          <p className="text-xs text-slate-500 mt-1">Manage scheduled runs, assign drivers and buses without conflicts</p>
        </div>
        <Button
          onClick={handleOpenAdd}
          leftIcon={<Plus className="h-4 w-4" />}
          className="shrink-0"
        >
          Schedule New Trip
        </Button>
      </div>

      {/* Status Filter */}
      <Card>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => { setStatusFilter(''); setPage(0); }}
            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
              statusFilter === '' ? 'bg-transit-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            All Trips
          </button>
          {TRIP_STATUSES.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => { setStatusFilter(st); setPage(0); }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                statusFilter === st ? 'bg-transit-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {st.toLowerCase().replace('_', ' ')}
            </button>
          ))}
        </div>
      </Card>

      {/* Trips Table */}
      <Card bodyClassName="p-0">
        {loading ? (
          <div className="py-16">
            <LoadingSpinner size="md" label="Loading transit schedules..." />
          </div>
        ) : trips.length === 0 ? (
          <div className="p-12 text-center">
            <CalendarDays className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-semibold text-slate-600">No trips found</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Schedule a trip to dispatch vehicles onto active lines.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Route</th>
                  <th className="px-6 py-3.5">Bus #</th>
                  <th className="px-6 py-3.5">Driver</th>
                  <th className="px-6 py-3.5">Scheduled Window</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {trips.map((trip) => (
                  <tr key={trip.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-3.5">
                      <div className="flex items-center gap-1.5">
                        <span className="rounded bg-transit-100 px-2 py-0.5 font-bold text-transit-800">
                          {trip.routeNumber}
                        </span>
                        <span className="font-semibold text-slate-800">{trip.routeName}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3.5 font-bold text-slate-700">
                      <span className="flex items-center gap-1">
                        <Bus className="h-3.5 w-3.5 text-slate-400" />
                        {trip.busNumber || '—'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-slate-700">
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        {trip.driverName || '—'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600 font-mono text-[11px]">
                      {trip.scheduledStartTime ? new Date(trip.scheduledStartTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'} &rarr;{' '}
                      {trip.scheduledEndTime ? new Date(trip.scheduledEndTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}
                    </td>
                    <td className="px-6 py-3.5">
                      {getStatusBadge(trip.status)}
                    </td>
                    <td className="px-6 py-3.5 text-right space-x-1.5">
                      {trip.status === 'SCHEDULED' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(trip.id, 'IN_PROGRESS')}
                          className="rounded border border-emerald-200 bg-emerald-50 px-2 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100"
                        >
                          Start
                        </button>
                      )}
                      {trip.status === 'IN_PROGRESS' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(trip.id, 'COMPLETED')}
                          className="rounded border border-sky-200 bg-sky-50 px-2 py-1 text-[11px] font-semibold text-sky-700 hover:bg-sky-100"
                        >
                          Complete
                        </button>
                      )}
                      {trip.status !== 'CANCELLED' && trip.status !== 'COMPLETED' && (
                        <button
                          type="button"
                          onClick={() => handleUpdateStatus(trip.id, 'CANCELLED')}
                          className="rounded border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100"
                        >
                          Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Add Trip Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Dispatch Scheduled Trip">
        {formError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateTrip} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Transit Route</label>
            <select
              value={formData.routeId}
              onChange={(e) => setFormData({ ...formData, routeId: e.target.value })}
              className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none bg-white"
            >
              {routes.map((r) => (
                <option key={r.id} value={r.id}>
                  Route {r.routeNumber} — {r.routeName} ({r.source} &rarr; {r.destination})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Bus</label>
              <select
                value={formData.busId}
                onChange={(e) => setFormData({ ...formData, busId: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none bg-white"
              >
                {buses.map((b) => (
                  <option key={b.id} value={b.id}>
                    Bus {b.busNumber} ({b.registrationNumber})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Assign Driver</label>
              <select
                value={formData.driverId}
                onChange={(e) => setFormData({ ...formData, driverId: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none bg-white"
              >
                {drivers.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.licenseNumber})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Scheduled Start Time</label>
              <input
                type="datetime-local"
                required
                value={formData.scheduledStartTime}
                onChange={(e) => setFormData({ ...formData, scheduledStartTime: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Scheduled End Time</label>
              <input
                type="datetime-local"
                required
                value={formData.scheduledEndTime}
                onChange={(e) => setFormData({ ...formData, scheduledEndTime: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={submitting}>Dispatch Trip</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminTripsPage;
