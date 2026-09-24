import React from 'react';
import { Outlet, NavLink } from 'react-router-dom';
import { Bus } from 'lucide-react';

export const PublicLayout = () => {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <header className="flex h-16 items-center justify-between px-6 sm:px-12 border-b border-slate-200 bg-white">
        <NavLink to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-transit-600 text-white shadow-md shadow-transit-500/20">
            <Bus className="h-5 w-5" />
          </div>
          <span className="font-bold text-slate-800 tracking-tight text-lg">Smart<span className="text-transit-600">Transit</span></span>
        </NavLink>
        <NavLink
          to="/"
          className="text-xs font-semibold text-slate-600 hover:text-transit-600 transition-colors"
        >
          &larr; Back to Passenger Portal
        </NavLink>
      </header>

      <main className="flex flex-1 items-center justify-center p-4 sm:p-6 lg:p-8">
        <Outlet />
      </main>

      <footer className="py-6 text-center text-xs text-slate-400 border-t border-slate-200 bg-white">
        &copy; {new Date().getFullYear()} SmartTransit Inc. Real-time smart bus tracking & platform management.
      </footer>
    </div>
  );
};

export default PublicLayout;
