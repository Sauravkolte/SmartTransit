import React, { useState, useEffect, useMemo } from 'react';
import { Bus, Plus, Search, Edit2, Trash2, Fuel, Users, AlertCircle, Wifi, WifiOff } from 'lucide-react';
import apiClient from '../../api/client';
import useTrackingStore from '../../store/useTrackingStore';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const BUS_TYPES = ['STANDARD', 'DELUXE', 'ELECTRIC', 'MINI', 'DOUBLE_DECKER'];
const FUEL_TYPES = ['DIESEL', 'CNG', 'ELECTRIC', 'HYBRID'];

export const AdminBusesPage = () => {
  const [buses, setBuses] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const { buses: liveBuses } = useTrackingStore();
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedFilter, setSelectedFilter] = useState('ALL'); // ALL, ONLINE, OFFLINE
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [selectedBus, setSelectedBus] = useState(null);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    busNumber: '',
    registrationNumber: '',
    busType: 'STANDARD',
    capacity: 40,
    fuelType: 'DIESEL',
    status: 'ACTIVE',
  });

  const fetchBuses = async () => {
    try {
      setLoading(true);
      const params = { page, size: 20 };
      if (search) params.search = search;

      const res = await apiClient.get('/admin/buses', { params });
      const content = res.data?.data?.content || res.data?.content || [];
      setBuses(content);
      setTotalPages(res.data?.data?.totalPages || res.data?.totalPages || 1);
    } catch (err) {
      console.error('Failed to fetch buses:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchDrivers = async () => {
    try {
      const res = await apiClient.get('/admin/drivers', { params: { size: 100 } });
      const list = res.data?.data?.content || res.data?.content || [];
      setDrivers(list);
    } catch (err) {
      console.warn('Could not fetch driver roster:', err);
    }
  };

  useEffect(() => {
    fetchBuses();
    fetchDrivers();
  }, [page]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    fetchBuses();
  };

  const getDriverForBus = (bus) => {
    // 1. Check live telemetry bus map
    const liveMatch = liveBuses[bus.id] || Object.values(liveBuses).find(b => b.busNumber === bus.busNumber);
    if (liveMatch?.driverName) return liveMatch.driverName;

    // 2. Check roster assignedBus
    const rosterMatch = drivers.find(d => d.assignedBus?.id === bus.id || d.assignedBus?.busNumber === bus.busNumber);
    if (rosterMatch?.name) return rosterMatch.name;

    return null;
  };

  const renderStatusBadge = (bus) => {
    const driverName = getDriverForBus(bus);
    if (bus.status === 'ACTIVE') {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 dark:bg-emerald-900/30 px-3 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
          <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
          {driverName ? `🟢 In Service - ${driverName}` : '🟢 In Service - Online'}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-semibold text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-700">
        <span className="h-2 w-2 rounded-full bg-slate-400" />
        ⚪ Standby - Available
      </span>
    );
  };

  // Online / Offline counts
  const onlineCount = useMemo(() => buses.filter(b => b.status === 'ACTIVE').length, [buses]);
  const offlineCount = useMemo(() => buses.filter(b => b.status !== 'ACTIVE').length, [buses]);

  // Filtered buses based on Online / Offline pill
  const filteredBuses = useMemo(() => {
    if (selectedFilter === 'ONLINE') {
      return buses.filter(b => b.status === 'ACTIVE');
    }
    if (selectedFilter === 'OFFLINE') {
      return buses.filter(b => b.status !== 'ACTIVE');
    }
    return buses;
  }, [buses, selectedFilter]);

  const handleOpenAdd = () => {
    setFormData({
      busNumber: '',
      registrationNumber: '',
      busType: 'STANDARD',
      capacity: 40,
      fuelType: 'DIESEL',
      status: 'ACTIVE',
    });
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (bus) => {
    setSelectedBus(bus);
    setFormData({
      busNumber: bus.busNumber,
      registrationNumber: bus.registrationNumber,
      busType: bus.busType,
      capacity: bus.capacity,
      fuelType: bus.fuelType || 'DIESEL',
      status: bus.status,
    });
    setFormError(null);
    setIsEditModalOpen(true);
  };

  const handleOpenDelete = (bus) => {
    setSelectedBus(bus);
    setIsDeleteModalOpen(true);
  };

  const handleCreateBus = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await apiClient.post('/admin/buses', formData);
      setIsAddModalOpen(false);
      fetchBuses();
    } catch (err) {
      setFormError(err.response?.data?.message || err.message || 'Failed to create bus');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateBus = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await apiClient.put(`/admin/buses/${selectedBus.id}`, formData);
      setIsEditModalOpen(false);
      fetchBuses();
    } catch (err) {
      setFormError(err.response?.data?.message || err.message || 'Failed to update bus');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteBus = async () => {
    setSubmitting(true);
    try {
      await apiClient.delete(`/admin/buses/${selectedBus.id}`);
      setIsDeleteModalOpen(false);
      fetchBuses();
    } catch (err) {
      console.error('Delete bus error', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800 dark:text-slate-100">Bus Fleet Management</h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Live online/offline status, vehicle specifications, and capacity</p>
        </div>
        <Button
          onClick={handleOpenAdd}
          leftIcon={<Plus className="h-4 w-4" />}
          className="shrink-0"
        >
          Add New Bus
        </Button>
      </div>

      {/* Online / Offline Fleet Telemetry Status Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Fleet */}
        <Card className="hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">Total Fleet</span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-transit-50 dark:bg-transit-900/40 text-transit-600 dark:text-transit-300">
              <Bus className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-800 dark:text-slate-100">{buses.length}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Registered Vehicles</span>
          </div>
        </Card>

        {/* Online Buses */}
        <Card className="hover:shadow-md transition-shadow border-emerald-100 dark:border-emerald-900/40">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider flex items-center gap-1.5">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
              </span>
              Online Buses
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-900/40 text-emerald-600 dark:text-emerald-300">
              <Wifi className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-emerald-600 dark:text-emerald-400">{onlineCount}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Buses In Service &amp; Online</span>
          </div>
        </Card>

        {/* Offline Buses */}
        <Card className="hover:shadow-md transition-shadow">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-slate-400" />
              Offline Buses
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
              <WifiOff className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold text-slate-700 dark:text-slate-300">{offlineCount}</span>
            <span className="text-xs text-slate-500 dark:text-slate-400 font-medium">Buses Offline / Standby</span>
          </div>
        </Card>
      </div>

      {/* Filters & Search */}
      <Card>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <form onSubmit={handleSearchSubmit} className="flex items-center gap-2 max-w-md w-full">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by registration or bus number..."
                className="w-full rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 py-2 pl-9 pr-3 text-xs placeholder:text-slate-400 focus:border-transit-500 focus:outline-none dark:text-white"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm">
              Search
            </Button>
          </form>

          {/* Status filter pills: All, Online, Offline */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => setSelectedFilter('ALL')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedFilter === 'ALL'
                  ? 'bg-transit-600 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              All Buses ({buses.length})
            </button>
            <button
              type="button"
              onClick={() => setSelectedFilter('ONLINE')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                selectedFilter === 'ONLINE'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 border border-emerald-200 dark:border-emerald-800'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-emerald-400" />
              Online ({onlineCount})
            </button>
            <button
              type="button"
              onClick={() => setSelectedFilter('OFFLINE')}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors flex items-center gap-1.5 ${
                selectedFilter === 'OFFLINE'
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              <span className="h-2 w-2 rounded-full bg-slate-400" />
              Offline ({offlineCount})
            </button>
          </div>
        </div>
      </Card>

      {/* Buses Table */}
      <Card bodyClassName="p-0">
        {loading ? (
          <div className="py-16">
            <LoadingSpinner size="md" label="Loading fleet records..." />
          </div>
        ) : filteredBuses.length === 0 ? (
          <div className="p-12 text-center">
            <Bus className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-semibold text-slate-600 dark:text-slate-300">No buses found</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Try adjusting your filter or register a new bus.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/75 dark:bg-slate-900 text-[11px] font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                <tr>
                  <th className="px-6 py-3.5">Bus #</th>
                  <th className="px-6 py-3.5">Registration</th>
                  <th className="px-6 py-3.5">Type</th>
                  <th className="px-6 py-3.5">Capacity</th>
                  <th className="px-6 py-3.5">Fuel</th>
                  <th className="px-6 py-3.5">Fleet Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredBuses.map((bus) => (
                  <tr key={bus.id} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="px-6 py-3.5 font-bold text-slate-800 dark:text-slate-100">
                      {bus.busNumber}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[11px] text-slate-600 dark:text-slate-400">
                      {bus.registrationNumber}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-700 dark:text-slate-300 capitalize">
                      {bus.busType ? bus.busType.toLowerCase().replace('_', ' ') : 'Standard'}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        {bus.capacity} seats
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600 dark:text-slate-400">
                      <span className="flex items-center gap-1">
                        <Fuel className="h-3.5 w-3.5 text-slate-400" />
                        {bus.fuelType || 'Diesel'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      {renderStatusBadge(bus)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(bus)}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 dark:border-blue-800 bg-blue-50 dark:bg-blue-900/30 px-2.5 py-1 text-xs font-semibold text-blue-700 dark:text-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
                          title="Edit Bus Details"
                        >
                          <Edit2 className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenDelete(bus)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-900/30 px-2.5 py-1 text-xs font-semibold text-rose-700 dark:text-rose-300 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-colors"
                          title="Delete Bus from Fleet"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Delete</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination controls */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 px-6 py-3 text-xs text-slate-500 dark:text-slate-400">
            <span>Page {page + 1} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 font-medium disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-slate-800 dark:text-white"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages - 1}
                onClick={() => setPage(page + 1)}
                className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1 font-medium disabled:opacity-50 hover:bg-slate-50 dark:hover:bg-slate-800 dark:text-white"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </Card>

      {/* Add Bus Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Register New Bus">
        {formError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-900/30 p-3 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateBus} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Bus Number</label>
              <input
                type="text"
                required
                value={formData.busNumber}
                onChange={(e) => setFormData({ ...formData, busNumber: e.target.value })}
                placeholder="e.g. CSB-106"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Registration #</label>
              <input
                type="text"
                required
                value={formData.registrationNumber}
                onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                placeholder="e.g. MH-20-BL-1106"
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Bus Type</label>
              <select
                value={formData.busType}
                onChange={(e) => setFormData({ ...formData, busType: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none dark:text-white"
              >
                {BUS_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Capacity</label>
              <input
                type="number"
                required
                min={10}
                max={120}
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 40 })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Fuel Type</label>
              <select
                value={formData.fuelType}
                onChange={(e) => setFormData({ ...formData, fuelType: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none dark:text-white"
              >
                {FUEL_TYPES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Initial Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none dark:text-white"
              >
                <option value="ACTIVE">ACTIVE (Online)</option>
                <option value="INACTIVE">INACTIVE (Offline)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" size="sm" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={submitting}>Register Bus</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Bus Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Update Bus Details">
        {formError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50 dark:bg-rose-900/30 p-3 text-xs text-rose-700 dark:text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleUpdateBus} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Bus Number</label>
              <input
                type="text"
                required
                value={formData.busNumber}
                onChange={(e) => setFormData({ ...formData, busNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Registration #</label>
              <input
                type="text"
                required
                value={formData.registrationNumber}
                onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Bus Type</label>
              <select
                value={formData.busType}
                onChange={(e) => setFormData({ ...formData, busType: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none dark:text-white"
              >
                {BUS_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Capacity</label>
              <input
                type="number"
                required
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 40 })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Fuel Type</label>
              <select
                value={formData.fuelType}
                onChange={(e) => setFormData({ ...formData, fuelType: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none dark:text-white"
              >
                {FUEL_TYPES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none dark:text-white"
              >
                <option value="ACTIVE">ACTIVE (Online)</option>
                <option value="INACTIVE">INACTIVE (Offline)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" size="sm" onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={submitting}>Save Changes</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} title="Confirm Decommission">
        <div className="space-y-4">
          <p className="text-xs text-slate-600 dark:text-slate-300">
            Are you sure you want to decommission bus <strong className="text-slate-900 dark:text-white">{selectedBus?.busNumber}</strong> ({selectedBus?.registrationNumber})?
          </p>
          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <Button variant="secondary" size="sm" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button>
            <Button variant="danger" size="sm" isLoading={submitting} onClick={handleDeleteBus}>Decommission Bus</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminBusesPage;
