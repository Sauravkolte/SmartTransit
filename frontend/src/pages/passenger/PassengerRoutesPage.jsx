import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Navigation, Search, Clock, MapPin, ArrowRight, Heart, Bus, Eye, AlertCircle } from 'lucide-react';
import apiClient from '../../api/client';
import useAuthStore from '../../store/useAuthStore';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import Modal from '../../components/common/Modal';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export const PassengerRoutesPage = () => {
  const [searchParams] = useSearchParams();
  const initialQuery = searchParams.get('q') || '';

  const [routes, setRoutes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(initialQuery);
  const [selectedRoute, setSelectedRoute] = useState(null);
  const [routeDetail, setRouteDetail] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [favoritedRouteIds, setFavoritedRouteIds] = useState(new Set());

  const { isAuthenticated } = useAuthStore();
  const navigate = useNavigate();

  const fetchRoutes = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/routes/active');
      setRoutes(res.data || []);
    } catch (err) {
      console.error('Failed to load active routes', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchFavorites = async () => {
    if (!isAuthenticated) return;
    try {
      const res = await apiClient.get('/passenger/favorites');
      const favList = res.data || [];
      const routeIds = new Set(
        favList.filter((f) => f.entityType === 'ROUTE').map((f) => f.entityId)
      );
      setFavoritedRouteIds(routeIds);
    } catch (err) {
      console.warn('Could not load favorites', err);
    }
  };

  useEffect(() => {
    fetchRoutes();
    fetchFavorites();
  }, [isAuthenticated]);

  const handleOpenDetail = async (route) => {
    setSelectedRoute(route);
    setDetailLoading(true);
    try {
      const res = await apiClient.get(`/routes/${route.id}/details`);
      setRouteDetail(res.data);
    } catch (err) {
      console.error('Failed to fetch route stops', err);
    } finally {
      setDetailLoading(false);
    }
  };

  const handleToggleFavorite = async (e, routeId) => {
    e.stopPropagation();
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }

    try {
      if (favoritedRouteIds.has(routeId)) {
        await apiClient.delete(`/passenger/favorites/route/${routeId}`);
        const next = new Set(favoritedRouteIds);
        next.delete(routeId);
        setFavoritedRouteIds(next);
      } else {
        await apiClient.post('/passenger/favorites', {
          entityType: 'ROUTE',
          entityId: routeId,
        });
        const next = new Set(favoritedRouteIds);
        next.add(routeId);
        setFavoritedRouteIds(next);
      }
    } catch (err) {
      console.error('Failed to toggle favorite', err);
    }
  };

  const filteredRoutes = routes.filter((r) => {
    const q = search.toLowerCase();
    return (
      (r.routeNumber || '').toLowerCase().includes(q) ||
      (r.routeName || '').toLowerCase().includes(q) ||
      (r.source || '').toLowerCase().includes(q) ||
      (r.destination || '').toLowerCase().includes(q)
    );
  });

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-8 space-y-6">
      {/* Page Title & Search Header */}
      <div className="text-center sm:text-left sm:flex sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            Transit Corridors & Schedules
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Explore bus routes across the city network, origin-destination lines, and stop sequences
          </p>
        </div>

        {/* Search input */}
        <div className="mt-4 sm:mt-0 relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search line, stop, or station..."
            className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-10 pr-4 text-xs placeholder:text-slate-400 focus:border-transit-500 focus:outline-none shadow-sm"
          />
        </div>
      </div>

      {/* Routes Grid */}
      {loading ? (
        <div className="py-20">
          <LoadingSpinner size="lg" label="Loading transit lines..." />
        </div>
      ) : filteredRoutes.length === 0 ? (
        <Card>
          <div className="p-12 text-center">
            <Navigation className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-2 text-xs font-semibold text-slate-700">No transit routes found</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Try searching for a different landmark or route code.</p>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredRoutes.map((route) => {
            const isFav = favoritedRouteIds.has(route.id);

            return (
              <div
                key={route.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-all group"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="rounded-xl bg-transit-600 px-3 py-1 text-sm font-extrabold text-white shadow-sm">
                      {route.routeNumber}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => handleToggleFavorite(e, route.id)}
                      className="rounded-full p-2 text-slate-300 hover:text-rose-500 hover:bg-rose-50 transition-colors"
                      title={isFav ? 'Remove Favorite' : 'Save Route'}
                    >
                      <Heart className={`h-4 w-4 ${isFav ? 'fill-rose-500 text-rose-500' : ''}`} />
                    </button>
                  </div>

                  <h3 className="mt-3 text-base font-bold text-slate-800 line-clamp-1">{route.routeName}</h3>

                  <div className="mt-2.5 flex items-center gap-1.5 text-xs text-slate-600 font-medium">
                    <span className="truncate">{route.source}</span>
                    <ArrowRight className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span className="truncate">{route.destination}</span>
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3 text-slate-400" />
                      {route.estimatedDurationMinutes ? `~${route.estimatedDurationMinutes} mins` : 'Frequent'}
                    </span>
                    <span>
                      {route.totalDistanceKm ? `${Number(route.totalDistanceKm).toFixed(1)} km` : 'City Loop'}
                    </span>
                  </div>
                </div>

                <div className="mt-5 flex items-center gap-2 border-t border-slate-100 pt-3">
                  <Button
                    variant="outline"
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => handleOpenDetail(route)}
                    leftIcon={<Eye className="h-3.5 w-3.5 text-slate-400" />}
                  >
                    Stops
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1 text-xs"
                    onClick={() => navigate(`/map?routeId=${route.id}`)}
                    leftIcon={<Bus className="h-3.5 w-3.5" />}
                  >
                    Track Live
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Stop Sequence Modal */}
      <Modal
        isOpen={!!selectedRoute}
        onClose={() => { setSelectedRoute(null); setRouteDetail(null); }}
        title={`Route ${selectedRoute?.routeNumber} - Stop Timetable`}
        maxWidth="max-w-xl"
      >
        {detailLoading ? (
          <div className="py-12">
            <LoadingSpinner size="md" label="Loading stop sequence..." />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-700 flex items-center justify-between">
              <div>
                <strong>Corridor:</strong> {selectedRoute?.source} &rarr; {selectedRoute?.destination}
              </div>
              <Badge variant="primary" size="sm">
                {routeDetail?.stops?.length || 0} Scheduled Stops
              </Badge>
            </div>

            <div className="relative border-l-2 border-transit-200 ml-4 pl-4 space-y-4 py-2">
              {routeDetail?.stops && routeDetail.stops.length > 0 ? (
                routeDetail.stops.map((stop, index) => (
                  <div key={stop.stopId || index} className="relative">
                    <span className="absolute -left-[25px] top-1 flex h-4 w-4 items-center justify-center rounded-full bg-transit-600 text-[9px] font-bold text-white">
                      {stop.stopSequence || index + 1}
                    </span>
                    <div className="text-xs font-bold text-slate-800">{stop.stopName}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">
                      {stop.distanceFromStartKm ? `${Number(stop.distanceFromStartKm).toFixed(2)} km from start` : 'Origin station'}
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-xs text-slate-400">No stops assigned to this route.</div>
              )}
            </div>

            <div className="pt-2 flex justify-end">
              <Button
                size="sm"
                onClick={() => {
                  const id = selectedRoute?.id;
                  setSelectedRoute(null);
                  navigate(`/map?routeId=${id}`);
                }}
                leftIcon={<Bus className="h-3.5 w-3.5" />}
              >
                Track Buses on Live Map
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default PassengerRoutesPage;
