import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { Bus, Home, MapPin, Navigation, Heart, User, LogIn, LogOut } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import clsx from 'clsx';

export const PassengerLayout = () => {
  const { isAuthenticated, user, logout } = useAuthStore();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const navLinks = [
    { to: '/', label: 'Home', icon: Home, end: true },
    { to: '/map', label: 'Live Map', icon: MapPin },
    { to: '/routes', label: 'Routes', icon: Navigation },
    { to: '/favorites', label: 'Favorites', icon: Heart },
  ];

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-800 pb-16 md:pb-0">
      {/* Top Header */}
      <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8">
        <NavLink to="/" className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-transit-600 text-white shadow-md shadow-transit-500/20">
            <Bus className="h-5 w-5" />
          </div>
          <span className="font-bold text-slate-800 tracking-tight text-lg">Smart<span className="text-transit-600">Transit</span></span>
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
                    isActive ? 'bg-transit-50 text-transit-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  )
                }
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        {/* Auth CTA */}
        <div className="flex items-center gap-3">
          {isAuthenticated ? (
            <div className="flex items-center gap-3">
              <span className="hidden sm:inline text-xs font-semibold text-slate-700">{user?.name || user?.email}</span>
              <button
                type="button"
                onClick={handleLogout}
                className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 transition-colors"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span>Sign Out</span>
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
              <NavLink
                to="/register"
                className="hidden sm:inline-flex items-center justify-center rounded-lg bg-transit-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-transit-700 transition-colors shadow-sm"
              >
                Register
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
        <NavLink
          to={isAuthenticated ? "/profile" : "/login"}
          className={({ isActive }) =>
            clsx(
              'flex flex-1 flex-col items-center justify-center gap-1 py-1 text-xs transition-colors',
              isActive ? 'text-transit-600 font-semibold' : 'text-slate-400 hover:text-slate-600'
            )
          }
        >
          <User className="h-5 w-5" />
          <span>{isAuthenticated ? 'Profile' : 'Sign In'}</span>
        </NavLink>
      </nav>
    </div>
  );
};

export default PassengerLayout;
