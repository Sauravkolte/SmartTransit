import { create } from 'zustand';

export const useTrackingStore = create((set, get) => ({
  // Active bus locations map: busId -> { busId, busNumber, latitude, longitude, speed, heading, tripId, routeId, updatedAt }
  buses: {},
  selectedBusId: null,
  selectedRouteId: null,
  etas: {}, // stopId -> [etaList]
  alerts: [], // active emergency alerts
  isConnected: false,

  setConnected: (isConnected) => set({ isConnected }),

  updateBusLocation: (telemetry) => {
    if (!telemetry || !telemetry.busId) return;
    set((state) => ({
      buses: {
        ...state.buses,
        [telemetry.busId]: {
          ...state.buses[telemetry.busId],
          ...telemetry,
          updatedAt: new Date().toISOString(),
        },
      },
    }));
  },

  updateBatchBusLocations: (telemetryList) => {
    if (!Array.isArray(telemetryList)) return;
    set((state) => {
      const nextBuses = { ...state.buses };
      telemetryList.forEach((telemetry) => {
        if (telemetry && telemetry.busId) {
          nextBuses[telemetry.busId] = {
            ...nextBuses[telemetry.busId],
            ...telemetry,
            updatedAt: new Date().toISOString(),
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
