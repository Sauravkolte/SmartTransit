import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import {
  Bus,
  Mail,
  Lock,
  Shield,
  User,
  Navigation,
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles,
  X,
  CheckCircle2,
} from 'lucide-react';

const ROLE_CONFIG = {
  passenger: {
    label: 'Passenger',
    subtitle: 'Real-time bus tracking, live ETAs & route stops',
    demoEmail: 'passenger@smarttransit.com',
    demoPass: 'Passenger@123',
    icon: User,
    badgeBg: 'bg-indigo-600 text-white shadow-indigo-500/30',
    tabActive: 'bg-indigo-600 text-white shadow-sm',
    btnClass: 'from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 shadow-indigo-500/25',
    ringFocus: 'focus:border-indigo-500 focus:ring-indigo-500/20',
    accentText: 'text-indigo-600 dark:text-indigo-400',
  },
  driver: {
    label: 'Driver',
    subtitle: 'Shift vehicle selection, live GPS cockpit & route timeline',
    demoEmail: 'driver@smarttransit.com',
    demoPass: 'Driver@123',
    icon: Navigation,
    badgeBg: 'bg-amber-500 text-slate-950 shadow-amber-500/30',
    tabActive: 'bg-amber-500 text-slate-950 shadow-sm font-bold',
    btnClass: 'from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 shadow-amber-500/25',
    ringFocus: 'focus:border-amber-500 focus:ring-amber-500/20',
    accentText: 'text-amber-600 dark:text-amber-400',
  },
  admin: {
    label: 'Admin',
    subtitle: 'Fleet command, driver roster, routes & dispatch center',
    demoEmail: 'admin@smarttransit.com',
    demoPass: 'Admin@123',
    icon: Shield,
    badgeBg: 'bg-purple-600 text-white shadow-purple-500/30',
    tabActive: 'bg-purple-600 text-white shadow-sm',
    btnClass: 'from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-purple-500/25',
    ringFocus: 'focus:border-purple-500 focus:ring-purple-500/20',
    accentText: 'text-purple-600 dark:text-purple-400',
  },
};

const DEMO_EMAILS = [
  'passenger@smarttransit.com',
  'driver@smarttransit.com',
  'admin@smarttransit.com',
];

const LoginPage = () => {
  const [activeTab, setActiveTab] = useState('passenger');
  const [email, setEmail] = useState(ROLE_CONFIG.passenger.demoEmail);
  const [password, setPassword] = useState(ROLE_CONFIG.passenger.demoPass);
  const [showPassword, setShowPassword] = useState(false);
  const [localError, setLocalError] = useState(null);

  const emailInputRef = useRef(null);
  const { login, isLoading, error, clearError } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || null;
  const currentRole = ROLE_CONFIG[activeTab] || ROLE_CONFIG.passenger;
  const RoleIcon = currentRole.icon;

  useEffect(() => {
    return () => clearError();
  }, [clearError]);

  const handleRoleSwitch = (roleKey) => {
    setActiveTab(roleKey);
    clearError();
    setLocalError(null);
    const cfg = ROLE_CONFIG[roleKey];
    // Auto-fill demo credentials if fields are empty or currently holding another demo account
    if (!email.trim() || DEMO_EMAILS.includes(email.trim().toLowerCase())) {
      setEmail(cfg.demoEmail);
      setPassword(cfg.demoPass);
    }
  };

  const handleClearForCustomAccount = () => {
    setEmail('');
    setPassword('');
    clearError();
    setLocalError(null);
    setTimeout(() => {
      emailInputRef.current?.focus();
    }, 50);
  };

  const performLogin = async (targetEmail, targetPassword) => {
    setLocalError(null);
    clearError();
    const cleanEmail = (targetEmail || '').trim();
    const cleanPass = targetPassword || '';

    if (!cleanEmail || !cleanPass) {
      setLocalError('Please enter both your email address and password.');
      return;
    }

    try {
      const data = await login(cleanEmail, cleanPass);
      const roles = data?.roles || data?.user?.roles || [];
      const roleNames = roles.map((r) => (typeof r === 'string' ? r : r.name));
      const isAdmin = roleNames.includes('ROLE_ADMIN') || roleNames.includes('ROLE_SUPER_ADMIN');
      const isDriver = roleNames.includes('ROLE_DRIVER');

      if (from && from !== '/login') {
        navigate(from, { replace: true });
      } else if (isAdmin) {
        navigate('/admin/dashboard', { replace: true });
      } else if (isDriver) {
        navigate('/driver', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      const msg =
        err?.response?.data?.message ||
        err?.message ||
        'Invalid email or password. Please check your credentials and try again.';
      setLocalError(msg);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleInstantDemo = async (roleKey) => {
    const cfg = ROLE_CONFIG[roleKey];
    setActiveTab(roleKey);
    setEmail(cfg.demoEmail);
    setPassword(cfg.demoPass);
    await performLogin(cfg.demoEmail, cfg.demoPass);
  };

  const displayError = localError || error;

  return (
    <div className="w-full max-w-[440px] mx-auto">
      <div className="rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 sm:p-7 shadow-xl shadow-slate-200/60 dark:shadow-black/50 transition-all">
        {/* Top Brand & Role Header */}
        <div className="text-center mb-5">
          <div className="inline-flex items-center justify-center mb-3">
            <div
              className={`flex h-12 w-12 items-center justify-center rounded-2xl shadow-lg transition-colors duration-300 ${currentRole.badgeBg}`}
            >
              <RoleIcon className="h-6 w-6" />
            </div>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Sign in to Smart<span className="text-indigo-600 dark:text-indigo-400">Transit</span>
          </h1>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {currentRole.subtitle}
          </p>
        </div>

        {/* Role Switcher Tabs */}
        <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 dark:bg-slate-800/90 p-1.5 mb-5 border border-slate-200/60 dark:border-slate-700/60">
          {Object.entries(ROLE_CONFIG).map(([key, cfg]) => {
            const Icon = cfg.icon;
            const isActive = activeTab === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => handleRoleSwitch(key)}
                className={`flex items-center justify-center gap-1.5 rounded-lg py-2 px-2.5 text-xs font-semibold transition-all duration-200 ${
                  isActive
                    ? cfg.tabActive
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-white/60 dark:hover:bg-slate-700/50'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0" />
                <span>{cfg.label}</span>
              </button>
            );
          })}
        </div>

        {/* Error Banner */}
        {displayError && (
          <div className="mb-4 flex items-start justify-between gap-2.5 rounded-xl border border-rose-200 dark:border-rose-800/80 bg-rose-50 dark:bg-rose-950/40 p-3 text-xs text-rose-700 dark:text-rose-300">
            <div className="flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-500 mt-0.5" />
              <span className="font-medium leading-relaxed">{displayError}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setLocalError(null);
                clearError();
              }}
              className="text-rose-400 hover:text-rose-600 dark:hover:text-rose-200"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Email Field */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="login-email"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                {activeTab === 'driver' ? 'Driver Login Email / ID' : 'Email Address'}
              </label>
              {email && (
                <button
                  type="button"
                  onClick={handleClearForCustomAccount}
                  className={`text-[11px] font-semibold hover:underline ${currentRole.accentText}`}
                >
                  Use another account
                </button>
              )}
            </div>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                <Mail className="h-4 w-4 text-slate-400" />
              </div>
              <input
                ref={emailInputRef}
                id="login-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={`Enter ${currentRole.label.toLowerCase()} email...`}
                className={`block w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/90 pl-10 pr-9 py-2.5 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${currentRole.ringFocus}`}
              />
              {email && (
                <button
                  type="button"
                  onClick={() => {
                    setEmail('');
                    emailInputRef.current?.focus();
                  }}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                  title="Clear email"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>

          {/* Password Field with Show/Hide Eye Toggle */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="login-password"
                className="block text-xs font-bold text-slate-700 dark:text-slate-300"
              >
                Password
              </label>
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className={`inline-flex items-center gap-1 text-[11px] font-semibold ${currentRole.accentText} hover:underline focus:outline-none`}
              >
                {showPassword ? (
                  <>
                    <EyeOff className="h-3 w-3" />
                    <span>Hide password</span>
                  </>
                ) : (
                  <>
                    <Eye className="h-3 w-3" />
                    <span>Show password</span>
                  </>
                )}
              </button>
            </div>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3.5">
                <Lock className="h-4 w-4 text-slate-400" />
              </div>
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className={`block w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800/90 pl-10 pr-11 py-2.5 text-sm font-medium text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:ring-2 transition-all ${currentRole.ringFocus}`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 focus:outline-none"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Primary Submit Button */}
          <button
            type="submit"
            disabled={isLoading}
            className={`w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r py-2.5 px-4 text-sm font-bold text-white shadow-lg transition-all transform active:scale-[0.99] disabled:opacity-60 ${currentRole.btnClass}`}
          >
            {isLoading ? (
              <span>Signing in to {currentRole.label}...</span>
            ) : (
              <>
                <span>Sign In as {currentRole.label}</span>
                <ArrowRight className="h-4 w-4" />
              </>
            )}
          </button>
        </form>

        {/* Compact 1-Click Instant Demo Access Bar */}
        <div className="mt-5 pt-4 border-t border-slate-200/80 dark:border-slate-800">
          <div className="flex items-center justify-between mb-2.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
              Instant 1-Click Demo Login
            </span>
            <span className="text-[10px] text-slate-400 dark:text-slate-500">
              Auto-login
            </span>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleInstantDemo('passenger')}
              className="flex flex-col items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 hover:bg-indigo-50 dark:hover:bg-indigo-950/40 hover:border-indigo-300 dark:hover:border-indigo-700 py-2 px-2 transition-all group"
            >
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                Passenger
              </span>
              <span className="text-[10px] text-slate-400 truncate max-w-full">
                Live Map
              </span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleInstantDemo('driver')}
              className="flex flex-col items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 hover:bg-amber-50 dark:hover:bg-amber-950/40 hover:border-amber-300 dark:hover:border-amber-700 py-2 px-2 transition-all group"
            >
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-amber-600 dark:group-hover:text-amber-400">
                Driver
              </span>
              <span className="text-[10px] text-slate-400 truncate max-w-full">
                Bus Cockpit
              </span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => handleInstantDemo('admin')}
              className="flex flex-col items-center justify-center rounded-xl border border-slate-200 dark:border-slate-700/80 bg-slate-50/70 dark:bg-slate-800/50 hover:bg-purple-50 dark:hover:bg-purple-950/40 hover:border-purple-300 dark:hover:border-purple-700 py-2 px-2 transition-all group"
            >
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 group-hover:text-purple-600 dark:group-hover:text-purple-400">
                Admin
              </span>
              <span className="text-[10px] text-slate-400 truncate max-w-full">
                Full Control
              </span>
            </button>
          </div>
        </div>

        {/* Footer Registration Link */}
        <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800/60 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span>Don&apos;t have an account?</span>
          <Link
            to="/register"
            className="font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-500 inline-flex items-center gap-1"
          >
            <span>Create Passenger Account</span>
            <ArrowRight className="h-3 w-3" />
          </Link>
        </div>
      </div>
    </div>
  );
};

export default LoginPage;
