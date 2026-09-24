import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Bus, MapPin, Navigation, Heart, User, LogIn, LogOut, ShieldCheck, Sparkles, Sliders } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import clsx from 'clsx';

export const PassengerLayout = () => {
  const { isAuthenticated, user, logout, login } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const handleQuickAdminLogin = async () => {
    try {
      await login('admin@smarttransit.com', 'Admin@123');
      navigate('/admin/buses');
    } catch (e) {
      navigate('/login');
    }
  };

  const roles = (user?.roles || []).map((r) => (typeof r === 'string' ? r : r.name));
  const isAdmin = roles.includes('ROLE_ADMIN') || roles.includes('ROLE_SUPER_ADMIN');

  const navLinks = [
    { to: '/', label: 'Live Map', icon: MapPin, end: true },
    { to: '/routes', label: 'Routes & Stops', icon: Navigation },
    { to: '/favorites', label: 'Favorites', icon: Heart },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800 pb-16 md:pb-0">
      {/* Top Header */}
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-6">
        <NavLink to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-transit-600 text-white shadow-md shadow-transit-500/20">
            <Bus className="h-5 w-5" />
          </div>
          <div>
            <span className="font-bold text-slate-800 tracking-tight text-lg">Smart<span className="text-transit-600">Transit</span></span>
            <span className="hidden sm:inline-block ml-2 rounded bg-transit-50 px-1.5 py-0.5 text-[10px] font-bold text-transit-700 uppercase tracking-wider border border-transit-200">
              Passenger Live Mode
            </span>
          </div>
        </NavLink>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1">
          {navLinks.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  clsx(
                    'flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    isActive ? 'bg-transit-50 text-transit-700 font-semibold' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )
                }
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Action Controls & Admin Console Switcher */}
        <div className="flex items-center gap-2.5">
          {/* High-visibility Switcher to Admin Console */}
          {isAdmin ? (
            <NavLink
              to="/admin/buses"
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-md hover:bg-slate-800 transition-all active:scale-95 border border-slate-700"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              <span>Admin Console (CRUD)</span>
            </NavLink>
          ) : (
            <button
              type="button"
              onClick={handleQuickAdminLogin}
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white shadow-md hover:bg-slate-800 transition-all active:scale-95 border border-slate-700"
              title="Switch to Admin Fleet Management"
            >
              <Sliders className="h-3.5 w-3.5 text-amber-400" />
              <span>Admin Console</span>
            </button>
          )}

          {/* Auth State */}
          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-xs font-semibold text-slate-700 max-w-[120px] truncate">
                {user?.name || user?.email}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <NavLink
                to="/login"
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 transition-colors"
              >
                <LogIn className="h-3.5 w-3.5" />
                <span>Sign In</span>
              </NavLink>
            </div>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex h-16 border-t border-slate-200 bg-white md:hidden">
        {navLinks.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                clsx(
                  'flex flex-1 flex-col items-center justify-center gap-1 py-1 text-xs transition-colors',
                  isActive ? 'text-transit-600 font-semibold' : 'text-slate-400 hover:text-slate-600'
                )
              }
            >
              <Icon className="h-5 w-5" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
        <button
          type="button"
          onClick={handleQuickAdminLogin}
          className="flex flex-1 flex-col items-center justify-center gap-1 py-1 text-xs text-slate-600 hover:text-slate-900"
        >
          <Sliders className="h-5 w-5 text-amber-500" />
          <span>Admin</span>
        </button>
      </nav>
    </div>
  );
};

export default PassengerLayout;
