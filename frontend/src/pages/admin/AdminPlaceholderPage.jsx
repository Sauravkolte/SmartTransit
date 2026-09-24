import React from 'react';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';

export const AdminPlaceholderPage = ({ title, description, moduleName }) => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">{title}</h1>
          <p className="text-xs text-slate-500 mt-1">{description}</p>
        </div>
        <Badge variant="primary" size="sm">Backend Ready (v1)</Badge>
      </div>

      <Card>
        <div className="rounded-xl border border-dashed border-slate-200 p-12 text-center">
          <h3 className="text-sm font-semibold text-slate-700">{moduleName} Console</h3>
          <p className="mt-2 text-xs text-slate-500 max-w-md mx-auto">
            Connected to Spring Boot API endpoints. Ready for full feature management view in Phase 18 (Admin Portal).
          </p>
        </div>
      </Card>
    </div>
  );
};

export default AdminPlaceholderPage;
