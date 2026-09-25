import React, { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle, ShieldAlert, Bus, MapPin, Clock, Filter, AlertCircle, Trash2 } from 'lucide-react';
import apiClient from '../../api/client';
import useTrackingStore from '../../store/useTrackingStore';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const SEVERITIES = ['ALL', 'CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];

export const AdminAlertsPage = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedSeverity, setSelectedSeverity] = useState('ALL');
  const [resolvedFilter, setResolvedFilter] = useState(false);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Resolution Modal
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [selectedAlert, setSelectedAlert] = useState(null);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const params = {
        page,
        size: 15,
        resolved: resolvedFilter,
      };
      if (selectedSeverity !== 'ALL') {
        params.severity = selectedSeverity;
      }

      const res = await apiClient.get('/admin/alerts', { params });
      setAlerts(res.data?.content || []);
      setTotalPages(res.data?.totalPages || 1);
    } catch (err) {
      console.error('Failed to fetch emergency alerts', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
  }, [page, selectedSeverity, resolvedFilter]);

  const handleOpenResolve = (alert) => {
    setSelectedAlert(alert);
    setResolutionNotes('Incident inspected and resolved by dispatch command.');
    setFormError(null);
    setIsResolveModalOpen(true);
  };

  const handleResolveAlert = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFormError(null);
    try {
      await apiClient.put(`/admin/alerts/${selectedAlert.id}/resolve`, {
        notes: resolutionNotes,
      });
      useTrackingStore.getState().removeAlert(selectedAlert.id);
      setIsResolveModalOpen(false);
      fetchAlerts();
    } catch (err) {
      setFormError(err.message || 'Failed to resolve emergency incident');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteAlert = async (id) => {
    // Optimistic removal so dispatchers can clear immediately
    setAlerts((prev) => prev.filter((a) => a.id !== id));
    useTrackingStore.getState().removeAlert(id);
    try {
      await apiClient.delete(`/admin/alerts/${id}`);
    } catch (err) {
      console.error('Failed to dismiss alert:', err);
      fetchAlerts();
    }
  };

  const getSeverityBadge = (severity) => {
    switch (severity) {
      case 'CRITICAL':
        return <Badge variant="danger" size="sm" dot>CRITICAL SOS</Badge>;
      case 'HIGH':
        return <Badge variant="danger" size="sm">HIGH</Badge>;
      case 'MEDIUM':
        return <Badge variant="warning" size="sm">MEDIUM</Badge>;
      default:
        return <Badge variant="neutral" size="sm">LOW</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Emergency & Incident Dispatch Center</h1>
          <p className="text-xs text-slate-500 mt-1">Live monitoring of driver SOS panic alerts, vehicle breakdowns & route emergencies</p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setResolvedFilter(!resolvedFilter)}
            className={`rounded-xl px-4 py-2 text-xs font-semibold border transition-colors ${
              resolvedFilter
                ? 'bg-slate-100 text-slate-700 border-slate-300'
                : 'bg-emerald-50 text-emerald-700 border-emerald-200'
            }`}
          >
            {resolvedFilter ? 'Showing Resolved History' : 'Showing Active Incidents'}
          </button>
        </div>
      </div>

      {/* Severity Filter Pills */}
      <Card>
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <span className="text-xs font-semibold text-slate-500 mr-2 flex items-center gap-1">
            <Filter className="h-3.5 w-3.5" /> Severity:
          </span>
          {SEVERITIES.map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => { setSelectedSeverity(sev); setPage(0); }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                selectedSeverity === sev ? 'bg-transit-600 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>
      </Card>

      {/* Alerts Table */}
      <Card bodyClassName="p-0">
        {loading ? (
          <div className="py-16">
            <LoadingSpinner size="md" label="Loading emergency alerts..." />
          </div>
        ) : alerts.length === 0 ? (
          <div className="p-12 text-center">
            <ShieldAlert className="mx-auto h-8 w-8 text-emerald-400" />
            <p className="mt-2 text-xs font-semibold text-slate-700">All clear</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              {resolvedFilter ? 'No past resolved alerts found.' : 'No active emergency or breakdown incidents pending dispatch.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-3.5">Severity</th>
                  <th className="px-6 py-3.5">Type & Incident</th>
                  <th className="px-6 py-3.5">Bus #</th>
                  <th className="px-6 py-3.5">Coordinates</th>
                  <th className="px-6 py-3.5">Reported At</th>
                  <th className="px-6 py-3.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alerts.map((alert) => (
                  <tr key={alert.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="px-6 py-3.5">
                      {getSeverityBadge(alert.severity)}
                    </td>
                    <td className="px-6 py-3.5">
                      <div className="font-bold text-slate-800 flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 text-rose-500" />
                        {alert.alertType ? alert.alertType.replace('_', ' ') : 'SOS Alert'}
                      </div>
                      <div className="text-[11px] text-slate-600 mt-0.5">{alert.message}</div>
                    </td>
                    <td className="px-6 py-3.5 font-bold text-slate-700">
                      <span className="flex items-center gap-1">
                        <Bus className="h-3.5 w-3.5 text-slate-400" />
                        {alert.busNumber || 'Vehicle'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 font-mono text-[11px] text-slate-600">
                      {alert.latitude && alert.longitude ? (
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-slate-400" />
                          {Number(alert.latitude).toFixed(4)}, {Number(alert.longitude).toFixed(4)}
                        </span>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-slate-500 text-[11px]">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3 text-slate-400" />
                        {alert.createdAt ? new Date(alert.createdAt).toLocaleString() : 'Recent'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {!alert.resolved ? (
                          <button
                            type="button"
                            onClick={() => handleOpenResolve(alert)}
                            className="rounded-lg bg-emerald-600 px-3 py-1 font-semibold text-white hover:bg-emerald-700 shadow-sm transition-colors text-[11px]"
                          >
                            Resolve
                          </button>
                        ) : (
                          <Badge variant="success" size="sm">Resolved</Badge>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDeleteAlert(alert.id)}
                          className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 text-[11px] font-semibold text-rose-600 hover:bg-rose-100 transition-colors"
                          title="Dismiss / Delete Alert"
                        >
                          <Trash2 className="h-3 w-3" />
                          <span>Dismiss</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {/* Resolve Incident Modal */}
      <Modal isOpen={isResolveModalOpen} onClose={() => setIsResolveModalOpen(false)} title="Resolve Incident & Clear Alert">
        {formError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{formError}</span>
          </div>
        )}

        <form onSubmit={handleResolveAlert} className="space-y-4">
          <p className="text-xs text-slate-600">
            Are you sure you want to mark alert <strong>{selectedAlert?.alertType}</strong> on Bus <strong>{selectedAlert?.busNumber}</strong> as resolved?
          </p>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Dispatcher Resolution Notes</label>
            <textarea
              required
              rows={3}
              value={resolutionNotes}
              onChange={(e) => setResolutionNotes(e.target.value)}
              className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsResolveModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={submitting} className="bg-emerald-600 hover:bg-emerald-700">
              Confirm Resolution
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default AdminAlertsPage;
