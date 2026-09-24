import React, { useState, useEffect } from 'react';
import { Settings, ShieldCheck, Edit2, Search, Clock, User, Globe, AlertCircle, Eye } from 'lucide-react';
import apiClient from '../../api/client';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export const AdminSettingsPage = () => {
  const [activeTab, setActiveTab] = useState('settings'); // 'settings' | 'audits'

  // Settings State
  const [settings, setSettings] = useState([]);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [selectedSetting, setSelectedSetting] = useState(null);
  const [settingValue, setSettingValue] = useState('');
  const [settingDesc, setSettingDesc] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [settingError, setSettingError] = useState(null);

  // Audits State
  const [audits, setAudits] = useState([]);
  const [auditsLoading, setAuditsLoading] = useState(false);
  const [auditPage, setAuditPage] = useState(0);
  const [totalAuditPages, setTotalAuditPages] = useState(1);
  const [selectedAudit, setSelectedAudit] = useState(null);

  const fetchSettings = async () => {
    try {
      setSettingsLoading(true);
      const res = await apiClient.get('/admin/settings');
      setSettings(res.data || []);
    } catch (err) {
      console.error('Failed to load system settings', err);
    } finally {
      setSettingsLoading(false);
    }
  };

  const fetchAudits = async () => {
    try {
      setAuditsLoading(true);
      const res = await apiClient.get('/admin/audit-logs', {
        params: { page: auditPage, size: 10 },
      });
      setAudits(res.data?.content || []);
      setTotalAuditPages(res.data?.totalPages || 1);
    } catch (err) {
      console.error('Failed to load audit logs', err);
    } finally {
      setAuditsLoading(false);
    }
  };

  useEffect(() => {
    if (activeTab === 'settings') {
      fetchSettings();
    } else {
      fetchAudits();
    }
  }, [activeTab, auditPage]);

  const handleOpenEdit = (setting) => {
    setSelectedSetting(setting);
    setSettingValue(setting.settingValue);
    setSettingDesc(setting.description || '');
    setSettingError(null);
    setIsEditModalOpen(true);
  };

  const handleUpdateSetting = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setSettingError(null);
    try {
      await apiClient.put(`/admin/settings/${selectedSetting.settingKey}`, {
        settingValue,
        description: settingDesc,
      });
      setIsEditModalOpen(false);
      fetchSettings();
    } catch (err) {
      setSettingError(err.message || 'Failed to update setting');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">System Settings & Compliance Audits</h1>
          <p className="text-xs text-slate-500 mt-1">Configure live operational parameters and inspect immutable administrative trails</p>
        </div>
        <div className="flex items-center gap-1 rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab('settings')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'settings' ? 'bg-transit-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            System Settings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('audits')}
            className={`rounded-lg px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'audits' ? 'bg-transit-600 text-white' : 'text-slate-600 hover:bg-slate-50'
            }`}
          >
            Audit Trail Logs
          </button>
        </div>
      </div>

      {activeTab === 'settings' ? (
        /* Settings Tab */
        <Card bodyClassName="p-0">
          {settingsLoading ? (
            <div className="py-16">
              <LoadingSpinner size="md" label="Loading system settings..." />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Setting Key</th>
                    <th className="px-6 py-3.5">Current Value</th>
                    <th className="px-6 py-3.5">Data Type</th>
                    <th className="px-6 py-3.5">Description</th>
                    <th className="px-6 py-3.5">Last Updated By</th>
                    <th className="px-6 py-3.5 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {settings.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-6 py-3.5 font-mono font-bold text-slate-800">
                        {s.settingKey}
                      </td>
                      <td className="px-6 py-3.5">
                        <span className="rounded-md bg-slate-100 px-2 py-1 font-mono text-slate-800 font-semibold">
                          {s.settingValue}
                        </span>
                      </td>
                      <td className="px-6 py-3.5">
                        <Badge variant="primary" size="sm">{s.dataType}</Badge>
                      </td>
                      <td className="px-6 py-3.5 text-slate-600 max-w-xs">
                        {s.description || '—'}
                      </td>
                      <td className="px-6 py-3.5 text-slate-500 text-[11px]">
                        <div>{s.updatedByName || 'System Default'}</div>
                        {s.updatedAt && (
                          <div className="text-[10px] text-slate-400">
                            {new Date(s.updatedAt).toLocaleDateString()}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() => handleOpenEdit(s)}
                          className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
                          title="Edit Setting"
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
        </Card>
      ) : (
        /* Audit Trail Logs Tab */
        <Card bodyClassName="p-0">
          {auditsLoading ? (
            <div className="py-16">
              <LoadingSpinner size="md" label="Loading compliance audit logs..." />
            </div>
          ) : audits.length === 0 ? (
            <div className="p-12 text-center text-xs text-slate-400">
              No audit log records recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50/75 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-3.5">Action</th>
                    <th className="px-6 py-3.5">Entity</th>
                    <th className="px-6 py-3.5">Entity ID</th>
                    <th className="px-6 py-3.5">Actor / User</th>
                    <th className="px-6 py-3.5">Client IP</th>
                    <th className="px-6 py-3.5">Timestamp</th>
                    <th className="px-6 py-3.5 text-right">Diff</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {audits.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-6 py-3.5">
                        <Badge
                          variant={a.action.includes('DELETE') ? 'danger' : a.action.includes('CREATE') ? 'success' : 'primary'}
                          size="sm"
                        >
                          {a.action}
                        </Badge>
                      </td>
                      <td className="px-6 py-3.5 font-semibold text-slate-700">
                        {a.entityType}
                      </td>
                      <td className="px-6 py-3.5 font-mono text-[11px] text-slate-500">
                        {a.entityId || '—'}
                      </td>
                      <td className="px-6 py-3.5 text-slate-700">
                        <div className="font-semibold">{a.userName || 'Administrator'}</div>
                        <div className="text-[10px] text-slate-400">{a.userEmail}</div>
                      </td>
                      <td className="px-6 py-3.5 font-mono text-[11px] text-slate-500">
                        {a.ipAddress || '127.0.0.1'}
                      </td>
                      <td className="px-6 py-3.5 text-slate-500 text-[11px]">
                        {a.createdAt ? new Date(a.createdAt).toLocaleString() : '—'}
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        {(a.oldValue || a.newValue) && (
                          <button
                            type="button"
                            onClick={() => setSelectedAudit(a)}
                            className="inline-flex items-center gap-1 rounded border border-slate-200 px-2 py-1 text-[11px] font-semibold text-slate-600 hover:bg-slate-50"
                          >
                            <Eye className="h-3 w-3" />
                            View
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Pagination */}
              {totalAuditPages > 1 && (
                <div className="flex items-center justify-between border-t border-slate-100 px-6 py-3 text-xs text-slate-500">
                  <span>Page {auditPage + 1} of {totalAuditPages}</span>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={auditPage === 0}
                      onClick={() => setAuditPage(auditPage - 1)}
                      className="rounded-lg border border-slate-200 px-3 py-1 font-medium disabled:opacity-50 hover:bg-slate-50"
                    >
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={auditPage >= totalAuditPages - 1}
                      onClick={() => setAuditPage(auditPage + 1)}
                      className="rounded-lg border border-slate-200 px-3 py-1 font-medium disabled:opacity-50 hover:bg-slate-50"
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </Card>
      )}

      {/* Edit Setting Modal */}
      <Modal isOpen={isEditModalOpen} onClose={() => setIsEditModalOpen(false)} title={`Configure ${selectedSetting?.settingKey}`}>
        {settingError && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{settingError}</span>
          </div>
        )}

        <form onSubmit={handleUpdateSetting} className="space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-slate-700">Setting Value</label>
              <span className="text-[11px] text-transit-600 font-mono font-semibold">
                Expected: {selectedSetting?.dataType}
              </span>
            </div>
            <input
              type="text"
              required
              value={settingValue}
              onChange={(e) => setSettingValue(e.target.value)}
              className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs font-mono focus:border-transit-500 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Description / Notes</label>
            <textarea
              rows={2}
              value={settingDesc}
              onChange={(e) => setSettingDesc(e.target.value)}
              className="w-full rounded-xl border border-slate-300 py-2 px-3 text-xs focus:border-transit-500 focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="secondary" size="sm" onClick={() => setIsEditModalOpen(false)}>Cancel</Button>
            <Button type="submit" size="sm" isLoading={submitting}>Save Setting</Button>
          </div>
        </form>
      </Modal>

      {/* Audit Diff Modal */}
      <Modal
        isOpen={!!selectedAudit}
        onClose={() => setSelectedAudit(null)}
        title={`Audit State Transition: ${selectedAudit?.action} on ${selectedAudit?.entityType}`}
        maxWidth="max-w-xl"
      >
        <div className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <div className="font-semibold text-slate-500 mb-1">Old State</div>
              <pre className="rounded-xl bg-slate-50 p-3 font-mono text-[11px] text-slate-700 overflow-x-auto border border-slate-200 max-h-48">
                {selectedAudit?.oldValue || '(Empty / Null)'}
              </pre>
            </div>
            <div>
              <div className="font-semibold text-slate-500 mb-1">New State</div>
              <pre className="rounded-xl bg-slate-50 p-3 font-mono text-[11px] text-slate-700 overflow-x-auto border border-slate-200 max-h-48">
                {selectedAudit?.newValue || '(Empty / Null)'}
              </pre>
            </div>
          </div>
          <div className="text-[11px] text-slate-400">
            Recorded by actor {selectedAudit?.userName} ({selectedAudit?.userEmail}) from IP {selectedAudit?.ipAddress}.
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default AdminSettingsPage;
