import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  MapPin,
  Bus,
  Users,
  Navigation,
  Signpost,
  CalendarDays,
  Wrench,
  AlertTriangle,
  BarChart3,
  Settings,
  X,
} from 'lucide-react';
import clsx from 'clsx';

const navItems = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/live-map', label: 'Live Fleet Map', icon: MapPin },
  { to: '/admin/buses', label: 'Buses', icon: Bus },
  { to: '/admin/drivers', label: 'Drivers', icon: Users },
  { to: '/admin/routes', label: 'Routes', icon: Navigation },
  { to: '/admin/stops', label: 'Stops', icon: Signpost },
  { to: '/admin/trips', label: 'Trips & Schedules', icon: CalendarDays },
  { to: '/admin/maintenance', label: 'Fleet Maintenance', icon: Wrench },
  { to: '/admin/alerts', label: 'Emergency Center', icon: AlertTriangle },
  { to: '/admin/reports', label: 'Analytics & Reports', icon: BarChart3 },
  { to: '/admin/settings', label: 'Settings & Audits', icon: Settings },
];

export const Sidebar = ({ isOpen, onClose }) => {
  return (
    <>
      {/* Mobile backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-200 bg-white transition-transform duration-300 lg:static lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Brand header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-transit-600 text-white shadow-md shadow-transit-500/20">
              <Bus className="h-5 w-5" />
            </div>
            <div>
              <span className="font-bold text-slate-800 tracking-tight text-base">Smart<span className="text-transit-600">Transit</span></span>
              <span className="block text-[10px] uppercase tracking-wider font-semibold text-slate-400">Admin Console</span>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 lg:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Navigation list */}
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={onClose}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all',
                    isActive
                      ? 'bg-transit-50 text-transit-700 shadow-sm'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Sidebar footer status */}
        <div className="border-t border-slate-200 p-4">
          <div className="rounded-xl bg-slate-50 p-3">
            <div className="text-xs font-semibold text-slate-700">Production Mode</div>
            <div className="text-[10px] text-slate-400 mt-0.5">API: v1 · PostgreSQL 16</div>
          </div>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
