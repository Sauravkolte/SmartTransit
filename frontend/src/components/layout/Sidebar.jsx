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
  ShieldCheck,
  Globe,
} from 'lucide-react';
import clsx from 'clsx';

const navItems = [
  { to: '/admin/dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
  { to: '/admin/live-map', label: 'Live Fleet Command', icon: MapPin },
  { to: '/admin/buses', label: 'Bus Fleet (CRUD)', icon: Bus },
  { to: '/admin/drivers', label: 'Driver Roster', icon: Users },
  { to: '/admin/routes', label: 'Transit Routes', icon: Navigation },
  { to: '/admin/stops', label: 'Bus Stops & Stations', icon: Signpost },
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
          className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={clsx(
          'fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-slate-800 bg-slate-900 text-slate-100 transition-transform duration-300 lg:static lg:translate-x-0',
          isOpen ? 'translate-x-0' : '-translate-x-full'
        )}
      >
        {/* Clickable Brand Header */}
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <NavLink
            to="/admin/dashboard"
            onClick={onClose}
            className="flex items-center gap-3 group focus:outline-none"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-500/30 group-hover:bg-indigo-500 transition-colors">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="font-bold text-white tracking-tight text-base block leading-none">
                Smart<span className="text-indigo-400">Transit</span>
              </span>
              <span className="inline-block mt-1 text-[10px] uppercase tracking-wider font-bold text-indigo-400">
                Admin Console
              </span>
            </div>
          </NavLink>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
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
                    'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-xs font-semibold transition-all',
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-600/25'
                      : 'text-slate-400 hover:bg-slate-800/80 hover:text-white'
                  )
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Quick link to Passenger Live View */}
        <div className="border-t border-slate-800 p-4 space-y-2">
          <NavLink
            to="/"
            className="flex items-center justify-center gap-2 w-full rounded-xl bg-slate-800 hover:bg-slate-700 px-3 py-2.5 text-xs font-semibold text-slate-200 transition-colors border border-slate-700"
          >
            <Globe className="h-3.5 w-3.5 text-emerald-400" />
            <span>View Passenger Map</span>
          </NavLink>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
