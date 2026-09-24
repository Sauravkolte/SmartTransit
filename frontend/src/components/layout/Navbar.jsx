import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, LogOut, User, Wifi, WifiOff, Menu } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import useTrackingStore from '../../store/useTrackingStore';
import Badge from '../common/Badge';

export const Navbar = ({ onToggleSidebar }) => {
  const { user, logout } = useAuthStore();
  const { isConnected, alerts } = useTrackingStore();
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2">
          {isConnected ? (
            <Badge variant="success" dot size="sm">
              <Wifi className="h-3 w-3 inline mr-1" />
              Live Telemetry
            </Badge>
          ) : (
            <Badge variant="warning" dot size="sm">
              <WifiOff className="h-3 w-3 inline mr-1" />
              Connecting...
            </Badge>
          )}

          {alerts && alerts.length > 0 && (
            <Badge variant="danger" size="sm">
              {alerts.length} Active Alert{alerts.length > 1 ? 's' : ''}
            </Badge>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => navigate('/')}
          className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm hover:bg-white hover:border-transit-400 hover:text-transit-600 transition-all active:scale-95"
          title="Switch to Commuter Passenger View"
        >
          <span className="text-sm">🌍</span>
          <span className="hidden sm:inline">Passenger Live Map</span>
        </button>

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

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowDropdown(!showDropdown)}
            className="flex items-center gap-2.5 rounded-full p-1.5 hover:bg-slate-100 transition-colors"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-transit-100 text-transit-700 font-semibold text-sm">
              {user?.name ? user.name.charAt(0).toUpperCase() : 'A'}
            </div>
            <div className="hidden text-left sm:block">
              <div className="text-xs font-semibold text-slate-700">{user?.name || 'Administrator'}</div>
              <div className="text-[10px] text-slate-400 capitalize">{user?.email || 'admin@smarttransit.com'}</div>
            </div>
          </button>

          {showDropdown && (
            <div className="absolute right-0 mt-2 w-48 rounded-xl border border-slate-100 bg-white py-1 shadow-lg ring-1 ring-black/5 z-50">
              <div className="px-4 py-2 border-b border-slate-100 sm:hidden">
                <p className="text-xs font-semibold text-slate-800">{user?.name}</p>
                <p className="text-[10px] text-slate-400 truncate">{user?.email}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowDropdown(false);
                  navigate('/admin/settings');
                }}
                className="flex w-full items-center gap-2 px-4 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
              >
                <User className="h-4 w-4" />
                System Settings
              </button>
              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2 px-4 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};

export default Navbar;
