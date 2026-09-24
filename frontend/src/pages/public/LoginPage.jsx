import React, { useState } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';
import { Mail, Lock, AlertCircle, ArrowRight, ShieldCheck } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import Button from '../../components/common/Button';

export const LoginPage = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState(null);

  const { login, isLoading } = useAuthStore();
  const navigate = useNavigate();
  const location = useLocation();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError(null);

    try {
      const data = await login(email, password);
      const roles = (data.user?.roles || []).map((r) => (typeof r === 'string' ? r : r.name));

      // Redirect destination
      const from = location.state?.from?.pathname;
      if (from) {
        navigate(from, { replace: true });
      } else if (roles.includes('ROLE_ADMIN') || roles.includes('ROLE_SUPER_ADMIN')) {
        navigate('/admin/dashboard', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setLocalError(err.message || 'Invalid email or password');
    }
  };

  const handleQuickAdmin = () => {
    setEmail('admin@smarttransit.com');
    setPassword('Admin@123');
  };

  return (
    <div className="w-full max-w-md">
      <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-xl shadow-slate-200/50">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Welcome Back</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in to access your transit portal</p>
        </div>

        {localError && (
          <div className="mb-6 flex items-center gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-500" />
            <span>{localError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@smarttransit.com"
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm placeholder:text-slate-400 focus:border-transit-500 focus:outline-none focus:ring-2 focus:ring-transit-500/20"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 py-2.5 pl-10 pr-4 text-sm placeholder:text-slate-400 focus:border-transit-500 focus:outline-none focus:ring-2 focus:ring-transit-500/20"
              />
            </div>
          </div>

          <Button
            type="submit"
            isLoading={isLoading}
            className="w-full mt-2"
            rightIcon={<ArrowRight className="h-4 w-4" />}
          >
            Sign In
          </Button>
        </form>

        {/* Demo Quickfill */}
        <div className="mt-6 border-t border-slate-100 pt-5">
          <div className="rounded-xl bg-slate-50 p-3 border border-slate-200/60">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <ShieldCheck className="h-4 w-4 text-transit-600" />
                <span>Demo Admin Credentials</span>
              </div>
              <button
                type="button"
                onClick={handleQuickAdmin}
                className="text-[11px] font-semibold text-transit-600 hover:text-transit-700 underline"
              >
                Auto-fill
              </button>
            </div>
            <p className="mt-1 text-[11px] text-slate-500">
              admin@smarttransit.com · Admin@123
            </p>
          </div>
        </div>

        <p className="mt-6 text-center text-xs text-slate-500">
          Don't have an account?{' '}
          <Link to="/register" className="font-semibold text-transit-600 hover:text-transit-700">
            Register as Passenger
          </Link>
        </p>
      </div>
    </div>
  );
};

export default LoginPage;
