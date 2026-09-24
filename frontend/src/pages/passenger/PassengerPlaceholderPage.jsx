import React from 'react';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';

export const PassengerPlaceholderPage = ({ title, description }) => {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">{title}</h1>
          <p className="text-xs text-slate-500 mt-1">{description}</p>
        </div>
        <Badge variant="primary" size="sm">Passenger Portal</Badge>
      </div>

      <Card>
        <div className="rounded-xl border border-dashed border-slate-200 p-12 text-center">
          <h3 className="text-sm font-semibold text-slate-700">{title}</h3>
          <p className="mt-2 text-xs text-slate-500 max-w-md mx-auto">
            Connected to public transit APIs. Ready for interactive passenger UI in Phase 19.
          </p>
        </div>
      </Card>
    </div>
  );
};

export default PassengerPlaceholderPage;
