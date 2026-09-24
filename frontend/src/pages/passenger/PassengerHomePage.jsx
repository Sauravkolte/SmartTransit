import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, MapPin, Navigation, Bus, Clock, Shield, ArrowRight, Heart } from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';

export const PassengerHomePage = () => {
  const [query, setQuery] = useState('');
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    if (query.trim()) {
      navigate(`/routes?q=${encodeURIComponent(query.trim())}`);
    }
  };

  return (
    <div className="space-y-12 pb-12">
      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-transit-50/80 via-white to-slate-50 pt-12 pb-16 px-4 sm:px-8 text-center border-b border-slate-200">
        <div className="mx-auto max-w-3xl">
          <Badge variant="primary" dot size="md" className="mb-4">
            Live GPS Tracking Enabled
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
            Track your city bus <span className="text-transit-600">in real-time</span>.
          </h1>
          <p className="mt-4 text-sm sm:text-base text-slate-600 max-w-xl mx-auto">
            Live GPS bus locations, dynamic arrival times (ETA), route timetables, and journey planning at your fingertips.
          </p>

          {/* Quick Search Box */}
          <form onSubmit={handleSearch} className="mt-8 mx-auto max-w-xl">
            <div className="relative flex items-center shadow-lg shadow-transit-500/10 rounded-2xl bg-white border border-slate-200 p-2">
              <Search className="h-5 w-5 text-slate-400 ml-3 shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search route number, origin, or stop name..."
                className="w-full bg-transparent px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
              />
              <Button type="submit" size="sm" className="shrink-0 rounded-xl">
                Search
              </Button>
            </div>
          </form>

          {/* Quick Action Badges */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/map')}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-transit-300 hover:text-transit-600 transition-colors shadow-sm"
            >
              <MapPin className="h-3.5 w-3.5 text-transit-600" />
              <span>Open Live Map</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/routes')}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-transit-300 hover:text-transit-600 transition-colors shadow-sm"
            >
              <Navigation className="h-3.5 w-3.5 text-indigo-600" />
              <span>Explore Routes</span>
            </button>
            <button
              type="button"
              onClick={() => navigate('/favorites')}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-transit-300 hover:text-transit-600 transition-colors shadow-sm"
            >
              <Heart className="h-3.5 w-3.5 text-rose-500" />
              <span>Saved Stops</span>
            </button>
          </div>
        </div>
      </section>

      {/* Feature Highlights Grid */}
      <section className="mx-auto max-w-6xl px-4 sm:px-8">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-transit-50 text-transit-600">
              <Bus className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-800">Live GPS Coordinates</h3>
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              Watch buses move along their routes on interactive Leaflet maps with speed and directional heading telemetry.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
              <Clock className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-800">Dynamic Arrival Times (ETA)</h3>
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              High-precision ETAs calculated using live vehicle speed, stop dwell times, and historical traffic factors.
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
              <Shield className="h-6 w-6" />
            </div>
            <h3 className="mt-4 text-base font-bold text-slate-800">Safety & Incident Alerts</h3>
            <p className="mt-2 text-xs text-slate-500 leading-relaxed">
              Real-time emergency broadcasts and route detour notifications ensure you are never stranded unexpectedly.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};

export default PassengerHomePage;
