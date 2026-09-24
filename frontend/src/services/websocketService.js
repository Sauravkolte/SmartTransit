import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import useTrackingStore from '../store/useTrackingStore';

class WebSocketService {
  constructor() {
    this.client = null;
    this.subscriptions = new Map();
    this.connected = false;
  }

  connect() {
    if (this.client && this.client.active) {
      return;
    }

    const socketUrl = window.location.origin ? `${window.location.origin}/ws/tracking` : 'http://localhost:8080/ws/tracking';

    this.client = new Client({
      webSocketFactory: () => new SockJS(socketUrl),
      reconnectDelay: 5000,
      heartbeatIncoming: 10000,
      heartbeatOutgoing: 10000,
      debug: (str) => {
        // Only log in dev mode if needed
        // console.debug('[STOMP]:', str);
      },
      onConnect: () => {
        console.log('[WebSocket] Connected to SmartTransit tracking broker');
        this.connected = true;
        useTrackingStore.getState().setConnected(true);

        // Auto-subscribe to fleet-wide tracking & emergency alerts
        this.subscribe('/topic/tracking/fleet', (data) => {
          if (Array.isArray(data)) {
            useTrackingStore.getState().updateBatchBusLocations(data);
          } else {
            useTrackingStore.getState().updateBusLocation(data);
          }
        });

        this.subscribe('/topic/alerts/emergency', (alert) => {
          useTrackingStore.getState().addAlert(alert);
        });

        // Re-establish any registered custom topic subscriptions
        this.subscriptions.forEach((callback, destination) => {
          this.doSubscribe(destination, callback);
        });
      },
      onDisconnect: () => {
        console.log('[WebSocket] Disconnected from tracking broker');
        this.connected = false;
        useTrackingStore.getState().setConnected(false);
      },
      onStompError: (frame) => {
        console.error('[WebSocket] Broker error: ' + frame.headers['message'], frame.body);
      },
    });

    this.client.activate();
  }

  disconnect() {
    if (this.client) {
      this.client.deactivate();
      this.client = null;
      this.connected = false;
      this.subscriptions.clear();
      useTrackingStore.getState().setConnected(false);
    }
  }

  subscribe(destination, callback) {
    this.subscriptions.set(destination, callback);
    if (this.connected && this.client) {
      return this.doSubscribe(destination, callback);
    }
    return null;
  }

  doSubscribe(destination, callback) {
    if (!this.client || !this.client.connected) return null;
    return this.client.subscribe(destination, (message) => {
      try {
        const payload = JSON.parse(message.body);
        callback(payload);
      } catch (e) {
        console.error(`Failed to parse WebSocket message from ${destination}:`, e);
      }
    });
  }

  unsubscribe(destination) {
    this.subscriptions.delete(destination);
  }
}

export const websocketService = new WebSocketService();
export default websocketService;
