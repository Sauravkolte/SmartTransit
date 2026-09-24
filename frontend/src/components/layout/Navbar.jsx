import React, { useState, useRef, useEffect } from 'react';
import { useNavigate, NavLink } from 'react-router-dom';
import { Bell, LogOut, User, Wifi, WifiOff, Menu, ShieldCheck, MapPin, Settings } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import useTrackingStore from '../../store/useTrackingStore';
import Badge from '../common/Badge';

export const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuthStore();
  const { isConnected, alerts } = useTrackingStore();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const initial = (user?.name || user?.email || 'A').charAt(0).toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2.5">
          <span className="hidden sm:inline-flex items-center gap-1.5 rounded-lg bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 border border-indigo-200">
            <ShieldCheck className="h-3.5 w-3.5 text-indigo-600" />
            Administrator Portal
          </span>

          {isConnected ? (
            <Badge variant="success" dot size="sm">
              <Wifi className="h-3 w-3 inline mr-1" />
              Telemetry Online
            </Badge>
          ) : (
            <Badge variant="warning" dot size="sm">
              <WifiOff className="h-3 w-3 inline mr-1" />
              Standby
            </Badge>
          )}

          {alerts && alerts.length > 0 && (
            <Badge variant="danger" size="sm">
              {alerts.length} Alert{alerts.length > 1 ? 's' : ''}
            </Badge>
          )}
        </div>
      </div>

      {/* Top-Right Controls & Circular Profile Icon */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => navigate('/admin/alerts')}
          className="relative rounded-full p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-700"
          title="Emergency Alerts"
        >
          <Bell className="h-5 w-5" />
          {alerts && alerts.length > 0 && (
            <span className="absolute right-1 top-1 flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-500" />
            </span>
          )}
        </button>

        {/* Small Circular Profile Icon in Top-Right Corner */}
        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setShowDropdown(!showDropdown)}
            className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-white font-bold text-sm shadow-md hover:bg-indigo-700 ring-2 ring-indigo-100 transition-all focus:outline-none"
            title={user?.name || 'Administrator Profile'}
          >
            {initial}
          </button>

          {showDropdown && (
            <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-slate-200 bg-white py-1.5 shadow-xl ring-1 ring-black/5 z-50">
              <div className="px-4 py-2.5 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-900 truncate">{user?.name || 'System Administrator'}</p>
                <p className="text-[11px] text-slate-500 truncate">{user?.email || 'admin@smarttransit.com'}</p>
                <span className="mt-1 inline-block rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
                  ADMIN ROLE
                </span>
              </div>

              <div className="py-1">
                <NavLink
                  to="/admin/dashboard"
                  onClick={() => setShowDropdown(false)}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <ShieldCheck className="h-4 w-4 text-indigo-600" />
                  Admin Dashboard
                </NavLink>
                <NavLink
                  to="/"
                  onClick={() => setShowDropdown(false)}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <MapPin className="h-4 w-4 text-emerald-600" />
                  Passenger Live Map
                </NavLink>
                <NavLink
                  to="/admin/settings"
                  onClick={() => setShowDropdown(false)}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Settings className="h-4 w-4 text-slate-400" />
                  System Settings
                </NavLink>
              </div>

              <div className="border-t border-slate-100 pt-1">
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  <LogOut className="h-4 w-4" />
                  Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
