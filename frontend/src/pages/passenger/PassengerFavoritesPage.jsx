import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Heart, Bus, Navigation, Signpost, Trash2, ArrowRight } from 'lucide-react';
import apiClient from '../../api/client';
import Card from '../../components/common/Card';
import Badge from '../../components/common/Badge';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export const PassengerFavoritesPage = () => {
  const [favorites, setFavorites] = useState([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const fetchFavorites = async () => {
    try {
      setLoading(true);
      const res = await apiClient.get('/passenger/favorites');
      setFavorites(res.data || []);
    } catch (err) {
      console.error('Failed to load favorites', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFavorites();
  }, []);

  const handleRemoveFavorite = async (favId) => {
    try {
      await apiClient.delete(`/passenger/favorites/${favId}`);
      setFavorites(favorites.filter((f) => f.id !== favId));
    } catch (err) {
      console.error('Failed to remove favorite', err);
    }
  };

  const routeFavorites = favorites.filter((f) => f.entityType === 'ROUTE');
  const busFavorites = favorites.filter((f) => f.entityType === 'BUS');
  const stopFavorites = favorites.filter((f) => f.entityType === 'STOP');

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Saved Transit Favorites
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Quick access to your daily commute routes, frequent bus numbers, and favorite stops
        </p>
      </div>

      {loading ? (
        <div className="py-20">
          <LoadingSpinner size="lg" label="Loading saved bookmarks..." />
        </div>
      ) : favorites.length === 0 ? (
        <Card>
          <div className="p-12 text-center">
            <Heart className="mx-auto h-8 w-8 text-rose-300" />
            <p className="mt-2 text-xs font-semibold text-slate-700">No favorites saved yet</p>
            <p className="text-[11px] text-slate-400 mt-0.5">
              Click the heart icon on any route or stop to save it here for instant live tracking.
            </p>
            <Button
              size="sm"
              className="mt-5"
              onClick={() => navigate('/routes')}
              leftIcon={<Navigation className="h-3.5 w-3.5" />}
            >
              Browse Transit Routes
            </Button>
          </div>
        </Card>
      ) : (
        <div className="space-y-6">
          {/* Saved Routes */}
          {routeFavorites.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <Navigation className="h-4 w-4 text-transit-600" />
                Saved Transit Corridors ({routeFavorites.length})
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {routeFavorites.map((fav) => (
                  <div
                    key={fav.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow transition-shadow"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-transit-100 text-transit-700 font-bold text-sm">
                        {fav.entityName ? fav.entityName.substring(0, 3) : 'RT'}
                      </div>
                      <div>
                        <div className="font-bold text-xs text-slate-800">{fav.entityName || `Route ${fav.entityId}`}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">Saved commute corridor</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => navigate(`/map?routeId=${fav.entityId}`)}
                        className="text-xs"
                      >
                        Track
                      </Button>
                      <button
                        type="button"
                        onClick={() => handleRemoveFavorite(fav.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Remove bookmark"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Saved Stops */}
          {stopFavorites.length > 0 && (
            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <Signpost className="h-4 w-4 text-emerald-600" />
                Saved Bus Stops ({stopFavorites.length})
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {stopFavorites.map((fav) => (
                  <div
                    key={fav.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 shadow-sm hover:shadow transition-shadow"
                  >
                    <div className="flex items-center gap-3">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 font-bold text-sm">
                        STP
                      </div>
                      <div>
                        <div className="font-bold text-xs text-slate-800">{fav.entityName || `Stop ${fav.entityId}`}</div>
                        <div className="text-[10px] text-slate-400 mt-0.5">Saved boarding point</div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleRemoveFavorite(fav.id)}
                        className="rounded-lg p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                        title="Remove bookmark"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default PassengerFavoritesPage;
