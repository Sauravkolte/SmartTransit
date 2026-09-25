import React, { useState, useEffect } from 'react';
import { Wrench, Plus, Bus, Calendar, DollarSign, User, CheckCircle2, AlertCircle } from 'lucide-react';
import apiClient from '../../api/client';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const MAINTENANCE_TYPES = ['ROUTINE_SERVICE', 'REPAIR', 'INSPECTION', 'TIRE_CHANGE', 'OIL_CHANGE', 'OVERHAUL'];
const MAINTENANCE_STATUSES = ['SCHEDULED', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'];

export const AdminMaintenancePage = () => {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [buses, setBuses] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const [formData, setFormData] = useState({
    busId: '',
    maintenanceType: 'ROUTINE_SERVICE',
    description: '',
    scheduledDate: new Date().toISOString().split('T')[0],
    cost: 0,
    mechanicName: '',
    mechanicContact: '',
    odometerReading: 50000,
    status: 'SCHEDULED',
  });

  const fetchRecords = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/admin/maintenance', { params: { page, size: 10 } });
      setRecords(res.data?.content || []);
      setTotalPages(res.data?.totalPages || 1);
    } catch (err) {
      console.error('Failed to load maintenance records', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRecords();
  }, [page]);

  const handleOpenAdd = async () => {
    setFormError(null);
    try {
      const res = await apiClient.get('/admin/buses', { params: { size: 50 } });
      const busList = res.data?.content || [];
      setBuses(busList);
      setFormData({
        busId: busList[0]?.id || '',
        maintenanceType: 'ROUTINE_SERVICE',
        description: 'Scheduled preventive servicing',
        scheduledDate: new Date().toISOString().split('T')[0],
        cost: 2500,
        mechanicName: 'Transit Fleet Services',
        mechanicContact: '+91 9822001122',
        odometerReading: 45000,
        status: 'SCHEDULED',
      });
      setIsAddModalOpen(true);
    } catch (e) {
      console.error('Failed to load buses for maintenance', e);
    }
  };

  const handleOpenEdit = (rec) => {
    setSelectedRecord(rec);
    setFormData({
      status: rec.status,
      cost: rec.cost || 0,
      completedDate: new Date().toISOString().split('T')[0],
      odometerReading: rec.odometerReading || 0,
      notes: rec.notes || 'Service inspected and cleared for active duty',
    });
    setFormError(null);
    setIsEditModalOpen(true);
  };

  const handleCreateRecord = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await apiClient.post('/admin/maintenance', formData);
      setIsAddModalOpen(false);
      fetchRecords();
    } catch (err) {
      setFormError(err.message || 'Failed to schedule maintenance');
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateRecord = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await apiClient.put(`/admin/maintenance/${selectedRecord.id}`, formData);
      setIsEditModalOpen(false);
      fetchRecords();
    } catch (err) {
      setFormError(err.message || 'Failed to update work order');
    } finally {
      setSubmitting(false);
    }
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'COMPLETED':
        return <Badge variant="success" size="sm" dot>Completed</Badge>;
      case 'IN_PROGRESS':
        return <Badge variant="primary" size="sm" dot>In Workshop</Badge>;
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
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Fleet Maintenance & Servicing</h1>
          <p className="text-xs text-slate-500 mt-1">Manage workshop repairs, service schedules & vehicle safety clearance</p>
        </div>
        <Button
          onClick={handleOpenAdd}
          leftIcon={<Plus className="h-4 w-4" />}
          className="shrink-0"
        >
          Schedule Service
        </Button>
      </div>

      {/* Table */}
      <Card bodyClassName="p-0">
        {loading ? (
          <div className="py-16">
            <LoadingSpinner size="md" label="Loading maintenance history..." />
          </div>
        ) : records.length === 0 ? (
          <div className="p-12 text-center">
            <Wrench className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-semibold text-slate-600">No maintenance records</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Schedule a work order to log bus servicing.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Bus # &amp; Availability</th>
                  <th className="px-6 py-3.5">What Happened / Issue</th>
                  <th className="px-6 py-3.5">Service Type</th>
                  <th className="px-6 py-3.5">Scheduled Date</th>
                  <th className="px-6 py-3.5">Workshop / Mechanic</th>
                  <th className="px-6 py-3.5">Maintenance Status</th>
                  <th className="px-6 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((rec) => {
                  const isAvailable = rec.status === 'COMPLETED' || rec.status === 'CANCELLED';
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="font-bold text-slate-800 flex items-center gap-1.5">
                            <Bus className="h-3.5 w-3.5 text-transit-600" />
                            {rec.busNumber}
                          </div>
                          {isAvailable ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700 border border-emerald-200">
                              🟢 Available
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700 border border-amber-200">
                              🔧 In Maintenance
                            </span>
                          )}
                        </div>
                        <div className="text-[10px] text-slate-400 font-mono mt-0.5">{rec.registrationNumber}</div>
                      </td>
                      <td className="px-6 py-3.5 max-w-xs">
                        <p className="text-slate-800 font-medium line-clamp-2">{rec.description || 'Routine preventive maintenance'}</p>
                      </td>
                      <td className="px-6 py-3.5 font-medium text-slate-700">
                        {rec.maintenanceType ? rec.maintenanceType.replace('_', ' ') : 'General'}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">
                        {rec.scheduledDate}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">
                        <div>{rec.mechanicName || '—'}</div>
                        <div className="text-[10px] text-slate-400">{rec.mechanicContact}</div>
                      </td>
                      <td className="px-6 py-3.5">
                        {getStatusBadge(rec.status)}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        {rec.status !== 'COMPLETED' && rec.status !== 'CANCELLED' && (
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(rec)}
                            className="rounded border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                          >
                            Update / Clear
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Schedule Service Modal */}
      <Modal isOpen={isAddModalOpen} onClose={() => setIsAddModalOpen(false)} title="Schedule Bus Servicing">
        {formError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleCreateRecord} className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Target Bus</label>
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
              <label className="block text-xs font-semibold text-slate-700 mb-1">Service Type</label>
              <select
                value={formData.maintenanceType}
                onChange={(e) => setFormData({ ...formData, maintenanceType: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none bg-white"
              >
                {MAINTENANCE_TYPES.map((t) => (
                  <option key={t} value={t}>{t.replace('_', ' ')}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              What Happened to the Bus? (Issue &amp; Reason for Maintenance)
            </label>
            <textarea
              required
              rows={3}
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe what happened: e.g. Engine overheating near railway station, brake pads worn out, flat tire replacement, routine oil change..."
              className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Scheduled Service Date</label>
            <input
              type="date"
              required
              value={formData.scheduledDate}
              onChange={(e) => setFormData({ ...formData, scheduledDate: e.target.value })}
              className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Workshop / Mechanic</label>
              <input
                type="text"
                value={formData.mechanicName}
                onChange={(e) => setFormData({ ...formData, mechanicName: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Number</label>
              <input
                type="tel"
                value={formData.mechanicContact}
                onChange={(e) => setFormData({ ...formData, mechanicContact: e.target.value })}
                className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsAddModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={submitting}>Schedule Service</Button>
          </div>
        </form>
      </Modal>

      {/* Complete Service Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title="Update Work Order">
        {formError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleUpdateRecord} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Work Order Status</label>
            <select
              value={formData.status}
              onChange={(e) => setFormData({ ...formData, status: e.target.value })}
              className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none bg-white"
            >
              {MAINTENANCE_STATUSES.map((s) => (
                <option key={s} value={s}>{s.replace('_', ' ')}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Completion Notes</label>
            <textarea
              rows={2}
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={submitting}>Update Work Order</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminMaintenancePage;
