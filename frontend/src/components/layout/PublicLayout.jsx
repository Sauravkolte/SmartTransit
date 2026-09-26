import React from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Bus, MapPin } from 'lucide-react';
import DarkModeToggle from '../common/DarkModeToggle';

export const PublicLayout = () => {
  return (
    <div className="relative flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors overflow-x-hidden">
      {/* Subtle ambient background accents */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
        <div className="absolute -top-32 left-1/2 -translate-x-1/2 h-96 w-[600px] rounded-full bg-indigo-500/10 dark:bg-indigo-500/15 blur-3xl" />
        <div className="absolute bottom-0 right-1/4 h-72 w-96 rounded-full bg-sky-500/10 dark:bg-sky-500/10 blur-3xl" />
      </div>

      {/* Compact Top Navigation */}
      <header className="relative z-10 flex h-14 items-center justify-between px-4 sm:px-8 border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md">
        <NavLink to="/" className="flex items-center gap-2.5 group">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm shadow-indigo-500/30 group-hover:bg-indigo-500 transition-colors">
            <Bus className="h-4 w-4" />
          </div>
          <span className="font-extrabold text-slate-900 dark:text-white tracking-tight text-base">
            Smart<span className="text-indigo-600 dark:text-indigo-400">Transit</span>
          </span>
        </NavLink>

        <div className="flex items-center gap-3">
          <NavLink
            to="/"
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:border-indigo-300 dark:hover:border-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-all"
          >
            <MapPin className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>Live Transit Map</span>
          </NavLink>
          <DarkModeToggle />
        </div>
      </header>

      {/* Main Centered Content Area */}
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-4 sm:py-6">
        <Outlet />
      </main>

      {/* Compact Footer */}
      <footer className="relative z-10 py-3 text-center text-[11px] text-slate-400 dark:text-slate-500 border-t border-slate-200/50 dark:border-slate-800/50 bg-white/40 dark:bg-slate-900/40">
        &copy; {new Date().getFullYear()} SmartTransit &middot; Real-time Public Transit Operations &amp; Passenger Telemetry
      </footer>
    </div>
  );
};

export default PublicLayout;
