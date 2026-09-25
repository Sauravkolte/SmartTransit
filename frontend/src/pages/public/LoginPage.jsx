import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import useAuthStore from '../../store/useAuthStore';
import Button from '../../components/common/Button';
import { Bus, Mail, Lock, Shield, User, Navigation, Info, ArrowRight, Eye, EyeOff } from 'lucide-react';

const LoginPage = () => {
  const [email, setEmail] = useState('passenger@smarttransit.com');
  const [password, setPassword] = useState('Passenger@123');
  const [showPassword, setShowPassword] = useState(false);
  const [activeTab, setActiveTab] = useState('passenger'); // admin, driver, passenger
  const { login, isLoading, error, clearError } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const from = location.state?.from?.pathname || null;

  useEffect(() => {
    return () => clearError();
  }, [clearError]);

  useEffect(() => {
    clearError();
  }, [activeTab, clearError]);

  const performLogin = async (targetEmail, targetPassword) => {
    try {
      const data = await login(targetEmail, targetPassword);
      const roles = data?.roles || data?.user?.roles || [];
      const roleNames = roles.map((r) => (typeof r === 'string' ? r : r.name));
      const isAdmin = roleNames.includes('ROLE_ADMIN') || roleNames.includes('ROLE_SUPER_ADMIN');
      const isDriver = roleNames.includes('ROLE_DRIVER');

      if (from) {
        navigate(from, { replace: true });
      } else if (isAdmin) {
        navigate('/admin/dashboard', { replace: true });
      } else if (isDriver) {
        navigate('/driver', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      console.error('Login failed:', err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    await performLogin(email, password);
  };

  const handleDemoClick = async (role, demoEmail, demoPassword) => {
    setEmail(demoEmail);
    setPassword(demoPassword);
    setActiveTab(role);
    clearError();
    await performLogin(demoEmail, demoPassword);
  };

  const getAccentColor = () => {
    switch (activeTab) {
      case 'admin': return 'text-purple-600';
      case 'driver': return 'text-amber-600';
      case 'passenger': return 'text-transit-600';
      default: return 'text-transit-600';
    }
  };

  const getBgColor = () => {
    switch (activeTab) {
      case 'admin': return 'bg-purple-600 hover:bg-purple-700';
      case 'driver': return 'bg-amber-600 hover:bg-amber-700';
      case 'passenger': return 'bg-transit-600 hover:bg-transit-700';
      default: return 'bg-transit-600 hover:bg-transit-700';
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Left Panel - Branding (Hidden on mobile) */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-transit-700 via-transit-800 to-slate-900 flex-col justify-between p-12 text-white">
        <div>
          <div className="flex items-center gap-3 mb-12">
            <div className="bg-white/10 p-3 rounded-xl backdrop-blur-sm">
              <Bus size={32} className="text-white" />
            </div>
            <span className="text-3xl font-bold tracking-tight">SmartTransit</span>
          </div>
          <h1 className="text-5xl font-extrabold leading-tight mb-6">
            Intelligent Public <br/>
            <span className="text-transit-300">Transportation</span>
          </h1>
          <p className="text-lg text-slate-300 max-w-md leading-relaxed">
            Experience the future of city transit with real-time tracking, seamless payments, and optimized routes designed for you.
          </p>
        </div>
        
        <div className="space-y-6">
          <div className="flex items-center gap-4 bg-white/5 p-4 rounded-xl border border-white/10 backdrop-blur-sm w-max">
            <div className="flex -space-x-4">
              <div className="w-10 h-10 rounded-full border-2 border-transit-800 bg-transit-500 flex items-center justify-center font-bold">1k+</div>
              <div className="w-10 h-10 rounded-full border-2 border-transit-800 bg-slate-600 flex items-center justify-center font-bold">🚌</div>
              <div className="w-10 h-10 rounded-full border-2 border-transit-800 bg-emerald-500 flex items-center justify-center font-bold">✨</div>
            </div>
            <div>
              <div className="font-semibold text-sm">Trusted by commuters</div>
              <div className="text-xs text-slate-400">Join the smart movement</div>
            </div>
          </div>
          <div className="text-sm text-slate-400">
            &copy; {new Date().getFullYear()} SmartTransit Inc. All rights reserved.
          </div>
        </div>
      </div>

      {/* Right Panel - Form */}
      <div className="flex-1 flex flex-col justify-center px-4 sm:px-6 lg:px-20 xl:px-24">
        <div className="mx-auto w-full max-w-md">
          {/* Mobile Logo */}
          <div className="flex items-center gap-2 mb-8 lg:hidden justify-center">
            <div className="bg-transit-100 p-2 rounded-lg">
              <Bus size={24} className="text-transit-600" />
            </div>
            <span className="text-2xl font-bold text-slate-900">SmartTransit</span>
          </div>

          <div className="text-center mb-10">
            <h2 className="text-3xl font-bold text-slate-900 mb-2">Welcome Back</h2>
            <p className="text-slate-500">Sign in to your account to continue</p>
          </div>

          {/* Role Tabs */}
          <div className="flex p-1 bg-slate-100 rounded-xl mb-8">
            <button
              type="button"
              onClick={() => {
                setActiveTab('passenger');
                setEmail('passenger@smarttransit.com');
                setPassword('Passenger@123');
              }}
              className={`flex-1 py-2.5 text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-all duration-200 ${
                activeTab === 'passenger' 
                  ? 'bg-white text-transit-700 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <User size={16} /> Passenger
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('driver');
                setEmail('driver@smarttransit.com');
                setPassword('Driver@123');
              }}
              className={`flex-1 py-2.5 text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-all duration-200 ${
                activeTab === 'driver' 
                  ? 'bg-white text-amber-700 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Navigation size={16} /> Driver
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('admin');
                setEmail('admin@smarttransit.com');
                setPassword('Admin@123');
              }}
              className={`flex-1 py-2.5 text-sm font-medium rounded-lg flex items-center justify-center gap-2 transition-all duration-200 ${
                activeTab === 'admin' 
                  ? 'bg-white text-purple-700 shadow-sm' 
                  : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              <Shield size={16} /> Admin
            </button>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 text-red-700 rounded-r-md flex items-start gap-3">
              <Info size={20} className="shrink-0 mt-0.5" />
              <p className="text-sm font-medium">{error}</p>
            </div>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2" htmlFor="email">
                Email Address
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Mail className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  id="email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="block w-full pl-10 pr-3 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-transit-500 focus:border-transit-500 sm:text-sm transition-colors"
                  placeholder="Enter your email"
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-slate-700" htmlFor="password">
                  Password
                </label>
                <Link to="#" className={`text-xs font-medium hover:underline ${getAccentColor()}`}>
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                  <Lock className="h-5 w-5 text-slate-400" />
                </div>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="block w-full pl-10 pr-11 py-3 border border-slate-200 rounded-xl focus:ring-2 focus:ring-transit-500 focus:border-transit-500 sm:text-sm transition-colors"
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-600 focus:outline-none"
                  title={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              className={`w-full flex items-center justify-center gap-2 ${getBgColor()} border-0`}
              disabled={isLoading}
              isLoading={isLoading}
            >
              Sign In
              {!isLoading && <ArrowRight size={18} />}
            </Button>
          </form>

          {/* Demo Credentials */}
          <div className="mt-12 pt-8 border-t border-slate-200">
            <h3 className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Info size={14} /> Quick Login (Demo)
            </h3>
            <div className="space-y-3">
              <button 
                type="button"
                onClick={() => handleDemoClick('passenger', 'passenger@smarttransit.com', 'Passenger@123')}
                className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-transit-300 hover:bg-transit-50 transition-colors flex justify-between items-center group"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900 group-hover:text-transit-700">Passenger Demo</div>
                  <div className="text-xs text-slate-500">passenger@smarttransit.com</div>
                </div>
                <div className="bg-slate-100 p-1.5 rounded-md text-slate-400 group-hover:bg-transit-100 group-hover:text-transit-600">
                  <ArrowRight size={14} />
                </div>
              </button>

              <button 
                type="button"
                onClick={() => handleDemoClick('driver', 'driver@smarttransit.com', 'Driver@123')}
                className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-amber-300 hover:bg-amber-50 transition-colors flex justify-between items-center group"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900 group-hover:text-amber-700">Driver Demo</div>
                  <div className="text-xs text-slate-500">driver@smarttransit.com</div>
                </div>
                <div className="bg-slate-100 p-1.5 rounded-md text-slate-400 group-hover:bg-amber-100 group-hover:text-amber-600">
                  <ArrowRight size={14} />
                </div>
              </button>

              <button 
                type="button"
                onClick={() => handleDemoClick('admin', 'admin@smarttransit.com', 'Admin@123')}
                className="w-full text-left p-3 rounded-lg border border-slate-200 hover:border-purple-300 hover:bg-purple-50 transition-colors flex justify-between items-center group"
              >
                <div>
                  <div className="text-sm font-medium text-slate-900 group-hover:text-purple-700">Admin Demo</div>
                  <div className="text-xs text-slate-500">admin@smarttransit.com</div>
                </div>
                <div className="bg-slate-100 p-1.5 rounded-md text-slate-400 group-hover:bg-purple-100 group-hover:text-purple-600">
                  <ArrowRight size={14} />
                </div>
              </button>
            </div>
          </div>
          
          <div className="mt-8 text-center text-sm text-slate-500">
            Don't have an account?{' '}
            <Link to="/register" className="font-medium text-transit-600 hover:text-transit-500">
              Sign up as passenger
            </Link>
          </div>

        </div>
      </div>
    </div>
  );
};

export default LoginPage;
