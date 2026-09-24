import { create } from 'zustand';

const isRecentTimestamp = (ts) => {
  if (!ts) return false;
  const diffMs = Date.now() - new Date(ts).getTime();
  return diffMs >= 0 && diffMs <= 2 * 60 * 1000; // within 2 minutes
};

export const useTrackingStore = create((set, get) => ({
  // Active bus locations map: busId -> { busId, busNumber, latitude, longitude, speed, heading, tripId, routeId, updatedAt, stale }
  buses: {},
  selectedBusId: null,
  selectedRouteId: null,
  etas: {}, // stopId -> [etaList]
  alerts: [], // active emergency alerts
  isConnected: false,

  setConnected: (isConnected) => set({ isConnected }),

  updateBusLocation: (telemetry) => {
    const busId = telemetry?.busId || telemetry?.id;
    if (!telemetry || !busId) return;
    set((state) => ({
      buses: {
        ...state.buses,
        [busId]: {
          ...state.buses[busId],
          ...telemetry,
          busId,
          latitude: telemetry.latitude ?? telemetry.currentLatitude,
          longitude: telemetry.longitude ?? telemetry.currentLongitude,
          speed: telemetry.speed ?? telemetry.currentSpeed ?? 0,
          heading: telemetry.bearing ?? telemetry.heading ?? telemetry.currentBearing ?? 0,
          recordedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          stale: false,
        },
      },
    }));
  },

  updateBatchBusLocations: (telemetryList) => {
    if (!Array.isArray(telemetryList)) return;
    set(() => {
      const nextBuses = {};
      telemetryList.forEach((telemetry) => {
        const busId = telemetry?.busId || telemetry?.id;
        if (telemetry && busId) {
          const recordedAt = telemetry.recordedAt || telemetry.lastLocationUpdate || telemetry.updatedAt || null;
          const isRecent = isRecentTimestamp(recordedAt);
          const rawSpeed = telemetry.speed ?? telemetry.currentSpeed ?? 0;
          const rawHeading = telemetry.bearing ?? telemetry.heading ?? telemetry.currentBearing ?? 0;

          nextBuses[busId] = {
            ...telemetry,
            busId,
            latitude: telemetry.latitude ?? telemetry.currentLatitude,
            longitude: telemetry.longitude ?? telemetry.currentLongitude,
            speed: isRecent ? rawSpeed : 0,
            heading: isRecent ? rawHeading : 0,
            recordedAt,
            updatedAt: recordedAt,
            stale: !isRecent,
          };
        }
      });
      return { buses: nextBuses };
    });
  },

  updateEta: (stopId, etaData) => {
    set((state) => ({
      etas: {
        ...state.etas,
        [stopId]: etaData,
      },
    }));
  },

  addAlert: (alert) => {
    set((state) => ({
      alerts: [alert, ...state.alerts.filter((a) => a.id !== alert.id)],
    }));
  },

  removeAlert: (alertId) => {
    set((state) => ({
      alerts: state.alerts.filter((a) => a.id !== alertId),
    }));
  },

  setSelectedBusId: (busId) => set({ selectedBusId: busId }),
  setSelectedRouteId: (routeId) => set({ selectedRouteId: routeId }),

  clearTracking: () => set({ buses: {}, etas: {}, selectedBusId: null, selectedRouteId: null }),
}));

export default useTrackingStore;
