import React, { useState, useEffect } from 'react';
import { Bus, Plus, Search, Edit2, Trash2, Fuel, Users, AlertCircle } from 'lucide-react';
import apiClient from '../../api/client';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const BUS_TYPES = ['STANDARD', 'AC_VOLVO', 'ELECTRIC', 'MINI'];
const BUS_STATUSES = ['ACTIVE', 'INACTIVE', 'MAINTENANCE', 'BREAKDOWN'];
const FUEL_TYPES = ['DIESEL', 'CNG', 'ELECTRIC', 'HYBRID'];

export const AdminBusesPage = () => {
  const [buses, setBuses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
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
      const params = { page, size: 10 };
      if (selectedStatus) params.status = selectedStatus;
      if (search) params.search = search;

      const res = await apiClient.get('/admin/buses', { params });
      setBuses(res.data?.content || []);
      setTotalPages(res.data?.totalPages || 1);
    } catch (err) {
      console.error('Failed to fetch buses:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuses();
  }, [page, selectedStatus]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setPage(0);
    fetchBuses();
  };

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
      setFormError(err.message || 'Failed to create bus');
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
      setFormError(err.message || 'Failed to update bus');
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

  const getStatusBadge = (status) => {
    switch (status) {
      case 'ACTIVE':
        return <Badge variant="success" size="sm" dot>Active</Badge>;
      case 'MAINTENANCE':
        return <Badge variant="warning" size="sm" dot>Maintenance</Badge>;
      case 'BREAKDOWN':
        return <Badge variant="danger" size="sm" dot>Breakdown</Badge>;
      default:
        return <Badge variant="neutral" size="sm">Inactive</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Bus Fleet Management</h1>
          <p className="text-xs text-slate-500 mt-1">Manage platform vehicles, capacity, types & maintenance status</p>
        </div>
        <Button
          onClick={handleOpenAdd}
          leftIcon={<Plus className="h-4 w-4" />}
          className="shrink-0"
        >
          Add New Bus
        </Button>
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
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs placeholder:text-slate-400 focus:border-transit-500 focus:outline-none"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm">
              Search
            </Button>
          </form>

          {/* Status filter pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            <button
              type="button"
              onClick={() => { setSelectedStatus(''); setPage(0); }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedStatus === '' ? 'bg-transit-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              All
            </button>
            {BUS_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => { setSelectedStatus(status); setPage(0); }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  selectedStatus === status ? 'bg-transit-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {status.toLowerCase()}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Buses Table */}
      <Card bodyClassName="p-0">
        {loading ? (
          <div className="py-16">
            <LoadingSpinner size="md" label="Loading fleet records..." />
          </div>
        ) : buses.length === 0 ? (
          <div className="p-12 text-center">
            <Bus className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-semibold text-slate-600">No buses found</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Try adjusting your search criteria or register a new bus.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Bus #</th>
                  <th className="px-6 py-3.5">Registration</th>
                  <th className="px-6 py-3.5">Type</th>
                  <th className="px-6 py-3.5">Capacity</th>
                  <th className="px-6 py-3.5">Fuel</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {buses.map((bus) => (
                  <tr key={bus.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-3.5 font-bold text-slate-800">
                      {bus.busNumber}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[11px] text-slate-600">
                      {bus.registrationNumber}
                    </td>
                    <td className="px-6 py-3.5 font-medium text-slate-700 capitalize">
                      {bus.busType ? bus.busType.toLowerCase().replace('_', ' ') : 'Standard'}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      <span className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5 text-slate-400" />
                        {bus.capacity} seats
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      <span className="flex items-center gap-1">
                        <Fuel className="h-3.5 w-3.5 text-slate-400" />
                        {bus.fuelType || 'Diesel'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      {getStatusBadge(bus.status)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(bus)}
                          className="inline-flex items-center gap-1 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-700 hover:bg-blue-100 transition-colors shadow-xs"
                          title="Edit Bus Details"
                        >
                          <Edit2 className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenDelete(bus)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition-colors shadow-xs"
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
          <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3 text-xs text-slate-500">
            <span>Page {page + 1} of {totalPages}</span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page === 0}
                onClick={() => setPage(page - 1)}
                className="rounded-lg border border-slate-200 px-3 py-1 font-medium disabled:opacity-50 hover:bg-slate-50"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={page >= totalPages - 1}
                onClick={() => setPage(page + 1)}
                className="rounded-lg border border-slate-200 px-3 py-1 font-medium disabled:opacity-50 hover:bg-slate-50"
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
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateBus} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bus Number</label>
              <input
                type="text"
                required
                value={formData.busNumber}
                onChange={(e) => setFormData({ ...formData, busNumber: e.target.value })}
                placeholder="e.g. MH-BUS-101"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Registration #</label>
              <input
                type="text"
                required
                value={formData.registrationNumber}
                onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                placeholder="e.g. MH-20-AB-1234"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bus Type</label>
              <select
                value={formData.busType}
                onChange={(e) => setFormData({ ...formData, busType: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none bg-white"
              >
                {BUS_TYPES.map((t) => (
                  <option key={t} value={t}>{t}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Capacity</label>
              <input
                type="number"
                required
                min={10}
                max={120}
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 40 })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Fuel Type</label>
              <select
                value={formData.fuelType}
                onChange={(e) => setFormData({ ...formData, fuelType: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none bg-white"
              >
                {FUEL_TYPES.map((f) => (
                  <option key={f} value={f}>{f}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none bg-white"
              >
                {BUS_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={submitting}>Register Bus</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Bus Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Update Bus Details">
        {formError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleUpdateBus} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Bus Number</label>
              <input
                type="text"
                required
                value={formData.busNumber}
                onChange={(e) => setFormData({ ...formData, busNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Registration #</label>
              <input
                type="text"
                required
                value={formData.registrationNumber}
                onChange={(e) => setFormData({ ...formData, registrationNumber: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Status</label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none bg-white"
              >
                {BUS_STATUSES.map((s) => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Capacity</label>
              <input
                type="number"
                required
                value={formData.capacity}
                onChange={(e) => setFormData({ ...formData, capacity: parseInt(e.target.value) || 40 })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={submitting}>Save Changes</Button>
          </div>
        </form>
      </Modal>

      {/* Delete Bus Confirmation Modal */}
      <Modal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} title="Decommission Bus">
        <p className="text-xs text-slate-600">
          Are you sure you want to decommission bus <strong>{selectedBus?.busNumber}</strong> ({selectedBus?.registrationNumber})?
          This will soft-delete the vehicle from active operations.
        </p>
        <div className="flex justify-end gap-2 mt-6">
          <Button variant="secondary" size="sm" onClick={() => setIsDeleteModalOpen(false)}>Cancel</Button>
          <Button variant="danger" size="sm" isLoading={submitting} onClick={handleDeleteBus}>Confirm Decommission</Button>
        </div>
      </Modal>
    </div>
  );
};

export default AdminBusesPage;
