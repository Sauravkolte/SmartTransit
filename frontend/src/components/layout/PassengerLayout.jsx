import React, { useState, useRef, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import useAuthStore from '../../store/useAuthStore';
import {
  Bus,
  MapPin,
  Navigation,
  User,
  LogOut,
  ShieldCheck,
  Compass,
  LogIn,
  UserPlus,
} from 'lucide-react';

export const PassengerLayout = () => {
  const { user, isAuthenticated, logout } = useAuthStore();
  const navigate = useNavigate();
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  const roles = (user?.roles || []).map((r) => (typeof r === 'string' ? r : r.name));
  const isAdmin = roles.includes('ROLE_ADMIN') || roles.includes('ROLE_SUPER_ADMIN');
  const isDriver = roles.includes('ROLE_DRIVER');

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    await logout();
    setDropdownOpen(false);
    navigate('/');
  };

  const navLinks = [
    { name: 'Live Map', path: '/', icon: MapPin, end: true },
    { name: 'Routes & Stops', path: '/routes', icon: Navigation },
  ];

  const userInitial = (user?.name || user?.email || 'U').charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans pb-16 md:pb-0">
      {/* Top Header */}
      <header className="bg-white/95 backdrop-blur border-b border-slate-200 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Left: Brand Logo */}
            <div className="flex items-center gap-3">
              <NavLink to="/" className="flex items-center gap-2.5">
                <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-transit-600 text-white shadow-md shadow-transit-500/20">
                  <Bus className="h-5 w-5" />
                </div>
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  Smart<span className="text-transit-600">Transit</span>
                </span>
              </NavLink>
            </div>

            {/* Center: Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-2">
              {navLinks.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.name}
                    to={link.path}
                    end={link.end}
                    className={({ isActive }) =>
                      clsx(
                        'inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-semibold transition-all',
                        isActive
                          ? 'bg-transit-50 text-transit-700'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      )
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{link.name}</span>
                  </NavLink>
                );
              })}
            </nav>

            {/* Right: Small Circular Profile Icon in Top-Right Corner */}
            <div className="flex items-center gap-3" ref={dropdownRef}>
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDropdownOpen(!dropdownOpen)}
                  className={clsx(
                    'flex h-9 w-9 items-center justify-center rounded-full font-bold text-sm transition-all focus:outline-none shadow-sm',
                    isAuthenticated
                      ? 'bg-transit-600 text-white ring-2 ring-transit-100 hover:bg-transit-700'
                      : 'bg-slate-100 text-slate-700 border border-slate-200 hover:bg-transit-50 hover:text-transit-600'
                  )}
                  title={isAuthenticated ? (user?.name || 'Account Profile') : 'Sign In / Profile'}
                >
                  {isAuthenticated ? userInitial : <User className="h-4 w-4" />}
                </button>

                {dropdownOpen && (
                  <div className="absolute right-0 mt-2 w-56 rounded-2xl bg-white py-1.5 shadow-xl border border-slate-200 ring-1 ring-black/5 z-50">
                    {isAuthenticated ? (
                      <>
                        <div className="px-4 py-2.5 border-b border-slate-100">
                          <p className="text-xs font-bold text-slate-900 truncate">
                            {user?.name || user?.email}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{user?.email}</p>
                          <span className="mt-1 inline-block rounded bg-transit-50 px-1.5 py-0.5 text-[10px] font-bold text-transit-700 uppercase">
                            {isAdmin ? 'Administrator' : isDriver ? 'Transit Driver' : 'Passenger'}
                          </span>
                        </div>

                        <div className="py-1">
                          {isAdmin && (
                            <NavLink
                              to="/admin/dashboard"
                              onClick={() => setDropdownOpen(false)}
                              className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-50"
                            >
                              <ShieldCheck className="h-4 w-4" />
                              Open Admin Console
                            </NavLink>
                          )}

                          {isDriver && (
                            <NavLink
                              to="/driver"
                              onClick={() => setDropdownOpen(false)}
                              className="flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-amber-600 hover:bg-amber-50"
                            >
                              <Compass className="h-4 w-4" />
                              Open Driver Cockpit
                            </NavLink>
                          )}

                          <NavLink
                            to="/profile"
                            onClick={() => setDropdownOpen(false)}
                            className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <User className="h-4 w-4 text-slate-400" />
                            My Profile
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
                      </>
                    ) : (
                      <div className="py-1">
                        <div className="px-4 py-2 border-b border-slate-100">
                          <p className="text-xs font-bold text-slate-800">Account Portal</p>
                          <p className="text-[11px] text-slate-500">Passenger, Driver &amp; Admin Login</p>
                        </div>
                        <NavLink
                          to="/login"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2.5 text-xs font-semibold text-transit-600 hover:bg-transit-50"
                        >
                          <LogIn className="h-4 w-4" />
                          Sign In to Portal
                        </NavLink>
                        <NavLink
                          to="/register"
                          onClick={() => setDropdownOpen(false)}
                          className="flex items-center gap-2.5 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <UserPlus className="h-4 w-4 text-slate-400" />
                          Create Passenger Account
                        </NavLink>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full relative">
        <Outlet />
      </main>

      {/* Mobile Bottom Navigation Bar (Only Live Map & Routes - No Admin, No Favorites) */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white/95 backdrop-blur border-t border-slate-200 z-40">
        <div className="flex justify-around items-center h-16">
          {navLinks.map((link) => {
            const Icon = link.icon;
            return (
              <NavLink
                key={link.name}
                to={link.path}
                end={link.end}
                className={({ isActive }) =>
                  clsx(
                    'flex flex-col items-center justify-center flex-1 h-full gap-1 transition-colors',
                    isActive ? 'text-transit-600 font-bold' : 'text-slate-400 hover:text-slate-700 font-medium'
                  )
                }
              >
                <Icon className="h-5 w-5" />
                <span className="text-[11px]">{link.name}</span>
              </NavLink>
            );
          })}
        </div>
      </nav>
    </div>
  );
};

export default PassengerLayout;
