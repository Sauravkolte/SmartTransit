import React, { useState, useEffect } from 'react';
import { Users, Plus, Search, Edit2, AlertCircle, ShieldAlert, Bus, Eye, EyeOff, Trash2 } from 'lucide-react';
import apiClient from '../../api/client';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const DRIVER_STATUSES = ['AVAILABLE', 'ON_TRIP', 'OFF_DUTY', 'SUSPENDED'];

export const AdminDriversPage = () => {
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedStatus, setSelectedStatus] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [formError, setFormError] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    phone: '',
    licenseNumber: '',
    licenseExpiry: '',
    status: 'AVAILABLE',
  });

  const fetchDrivers = async () => {
    try {
      setLoading(true);
      const params = { page, size: 10 };
      if (selectedStatus) params.status = selectedStatus;
      if (search) params.search = search;

      const res = await apiClient.get('/admin/drivers', { params });
      setDrivers(res.data?.content || []);
      setTotalPages(res.data?.totalPages || 1);
    } catch (err) {
      console.error('Failed to fetch drivers:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDrivers();
  }, [page, selectedStatus]);

  const handleOpenAdd = () => {
    setFormData({
      name: '',
      email: '',
      password: 'Driver@123',
      phone: '',
      licenseNumber: '',
      licenseExpiry: new Date(Date.now() + 365 * 24 * 3600 * 1000).toISOString().split('T')[0],
      status: 'AVAILABLE',
    });
    setFormError(null);
    setIsAddModalOpen(true);
  };

  const handleOpenEdit = (driver) => {
    setSelectedDriver(driver);
    setFormData({
      name: driver.name,
      email: driver.email,
      phone: driver.phone || '',
      licenseNumber: driver.licenseNumber,
      licenseExpiry: driver.licenseExpiry || '',
      status: driver.status,
    });
    setFormError(null);
    setIsEditModalOpen(true);
  };

  const handleCreateDriver = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await apiClient.post('/admin/drivers', formData);
      setIsAddModalOpen(false);
      fetchDrivers();
    } catch (err) {
      setFormError(err.message || 'Failed to onboard driver');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateDriver = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await apiClient.put(`/admin/drivers/${selectedDriver.id}`, formData);
      setIsEditModalOpen(false);
      fetchDrivers();
    } catch (err) {
      setFormError(err.message || 'Failed to update driver');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'AVAILABLE':
        return <Badge variant="success" size="sm" dot>Available</Badge>;
      case 'ON_TRIP':
        return <Badge variant="primary" size="sm" dot>On Trip</Badge>;
      case 'SUSPENDED':
        return <Badge variant="danger" size="sm" dot>Suspended</Badge>;
      default:
        return <Badge variant="neutral" size="sm">Off Duty</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Driver Workforce Management</h1>
          <p className="text-xs text-slate-500 mt-1">Manage driver credentials, licensing, shifts & vehicle assignments</p>
        </div>
        <Button
          onClick={handleOpenAdd}
          leftIcon={<Plus className="h-4 w-4" />}
          className="shrink-0"
        >
          Onboard Driver
        </Button>
      </div>

      {/* Filters & Search */}
      <Card>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <form
            onSubmit={(e) => { e.preventDefault(); setPage(0); fetchDrivers(); }}
            className="flex items-center gap-2 max-w-md w-full"
          >
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search driver by name, email or license #..."
                className="w-full rounded-xl border border-slate-200 py-2 pl-9 pr-3 text-xs placeholder:text-slate-400 focus:border-transit-500 focus:outline-none"
              />
            </div>
            <Button type="submit" variant="secondary" size="sm">
              Search
            </Button>
          </form>

          {/* Status pills */}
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
            {DRIVER_STATUSES.map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => { setSelectedStatus(status); setPage(0); }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold capitalize transition-colors ${
                  selectedStatus === status ? 'bg-transit-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {status.toLowerCase().replace('_', ' ')}
              </button>
            ))}
          </div>
        </div>
      </Card>

      {/* Driver Roster Table */}
      <Card bodyClassName="p-0">
        {loading ? (
          <div className="py-16">
            <LoadingSpinner size="md" label="Loading driver roster..." />
          </div>
        ) : drivers.length === 0 ? (
          <div className="p-12 text-center">
            <Users className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-semibold text-slate-600">No drivers found</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Onboard a driver to assign them to trips.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Driver</th>
                  <th className="px-6 py-3.5">Contact</th>
                  <th className="px-6 py-3.5">License #</th>
                  <th className="px-6 py-3.5">Expiry Date</th>
                  <th className="px-6 py-3.5">Assigned Bus</th>
                  <th className="px-6 py-3.5">Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {drivers.map((driver) => (
                  <tr key={driver.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-3.5">
                      <div className="font-bold text-slate-800">{driver.name}</div>
                      <div className="text-[11px] text-slate-400">{driver.email}</div>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {driver.phone || '—'}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[11px] text-slate-700">
                      {driver.licenseNumber}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {driver.licenseExpiry}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {driver.assignedBusNumber ? (
                        <span className="flex items-center gap-1 font-medium text-slate-700">
                          <Bus className="h-3.5 w-3.5 text-transit-600" />
                          {driver.assignedBusNumber}
                        </span>
                      ) : (
                        <span className="text-slate-400">Unassigned</span>
                      )}
                    </td>
                    <td className="px-6 py-3.5">
                      {getStatusBadge(driver.status)}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleOpenEdit(driver)}
                        className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                        title="Edit Driver Status"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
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

      {/* Onboard Driver Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Onboard Transit Driver">
        {formError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateDriver} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="Driver Name"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address</label>
              <input
                type="email"
                required
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="driver@smarttransit.com"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone Number</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                placeholder="+91 9876543210"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">App Login Password</label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={formData.password}
                  onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                  className="w-full rounded-xl border border-slate-300 py-2 pl-3 pr-10 text-xs focus:border-transit-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Commercial License #</label>
              <input
                type="text"
                required
                value={formData.licenseNumber}
                onChange={(e) => setFormData({ ...formData, licenseNumber: e.target.value })}
                placeholder="DL-XXXXXXXXXXXX"
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">License Expiry Date</label>
              <input
                type="date"
                required
                value={formData.licenseExpiry}
                onChange={(e) => setFormData({ ...formData, licenseExpiry: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={submitting}>Register Driver</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Driver Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Update Driver Status">
        {formError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleUpdateDriver} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Operational Shift Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none bg-white"
            >
              {DRIVER_STATUSES.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Phone</label>
              <input
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={submitting}>Save Driver</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminDriversPage;
