import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Shield, Star, LogOut, MessageSquare } from 'lucide-react';
import useAuthStore from '../../store/useAuthStore';
import apiClient from '../../api/client';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import PassengerFeedbackModal from '../../components/feedback/PassengerFeedbackModal';

export const PassengerProfilePage = () => {
  const { user, logout } = useAuthStore();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isFeedbackModalOpen, setIsFeedbackModalOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const res = await apiClient.get('/passenger/profile');
        setProfile(res.data);
      } catch (err) {
        console.warn('Could not load passenger profile endpoint, using auth store', err);
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, []);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const displayName = profile?.name || user?.name || 'Passenger Rider';
  const displayEmail = profile?.email || user?.email || 'user@smarttransit.com';
  const displayPhone = profile?.phone || user?.phone || 'Not registered';

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Passenger Profile & Settings
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Manage your account credentials, view saved transit preferences, and rate trips
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
        {/* User Card */}
        <Card className="sm:col-span-1 text-center flex flex-col items-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-transit-100 text-transit-700 text-2xl font-bold shadow-md shadow-transit-500/10 mb-4">
            {displayName.charAt(0).toUpperCase()}
          </div>
          <h2 className="text-base font-bold text-slate-800">{displayName}</h2>
          <p className="text-xs text-slate-400 mt-0.5">{displayEmail}</p>

          <div className="mt-4 flex flex-wrap justify-center gap-1.5">
            <Badge variant="primary" size="sm">Verified Rider</Badge>
            <Badge variant="success" size="sm">Active Account</Badge>
          </div>

          <div className="mt-6 w-full space-y-2 border-t border-slate-100 pt-4">
            <Button
              variant="outline"
              size="sm"
              className="w-full text-xs"
              onClick={() => setIsFeedbackModalOpen(true)}
              leftIcon={<Star className="h-3.5 w-3.5 text-amber-500" />}
            >
              Rate Transit Quality
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="w-full text-xs text-rose-600 hover:bg-rose-50"
              onClick={handleLogout}
              leftIcon={<LogOut className="h-3.5 w-3.5" />}
            >
              Sign Out
            </Button>
          </div>
        </Card>

        {/* Account Details & Settings */}
        <div className="sm:col-span-2 space-y-4">
          <Card title="Account Details" subtitle="Primary contact info registered for ticketing & alerts">
            <div className="space-y-4 text-xs">
              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="flex items-center gap-2 text-slate-500 font-medium">
                  <User className="h-4 w-4 text-slate-400" />
                  Full Name
                </span>
                <span className="font-bold text-slate-800">{displayName}</span>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="flex items-center gap-2 text-slate-500 font-medium">
                  <Mail className="h-4 w-4 text-slate-400" />
                  Email Address
                </span>
                <span className="font-mono text-slate-700">{displayEmail}</span>
              </div>

              <div className="flex items-center justify-between py-2 border-b border-slate-100">
                <span className="flex items-center gap-2 text-slate-500 font-medium">
                  <Phone className="h-4 w-4 text-slate-400" />
                  Phone Number
                </span>
                <span className="font-mono text-slate-700">{displayPhone}</span>
              </div>

              <div className="flex items-center justify-between py-2">
                <span className="flex items-center gap-2 text-slate-500 font-medium">
                  <Shield className="h-4 w-4 text-slate-400" />
                  Account Security
                </span>
                <span className="text-emerald-600 font-semibold">JWT Authenticated · Active Session</span>
              </div>
            </div>
          </Card>

          <Card title="Notification Preferences" subtitle="Configure channels for route delay alerts and arrival alerts">
            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between py-1">
                <div>
                  <div className="font-semibold text-slate-800">In-App Live Alerts</div>
                  <div className="text-[11px] text-slate-400">Receive banner alerts when buses arrive at saved stops</div>
                </div>
                <input type="checkbox" defaultChecked className="rounded border-slate-300 text-transit-600 focus:ring-transit-500" />
              </label>

              <label className="flex items-center justify-between py-1 border-t border-slate-100 pt-3">
                <div>
                  <div className="font-semibold text-slate-800">Emergency Disruption Broadcasts</div>
                  <div className="text-[11px] text-slate-400">Alert me when accidents or road closures affect city routes</div>
                </div>
                <input type="checkbox" defaultChecked className="rounded border-slate-300 text-transit-600 focus:ring-transit-500" />
              </label>
            </div>
          </Card>
        </div>
      </div>

      <PassengerFeedbackModal
        isOpen={isFeedbackModalOpen}
        onClose={() => setIsFeedbackModalOpen(false)}
      />
    </div>
  );
};

export default PassengerProfilePage;
