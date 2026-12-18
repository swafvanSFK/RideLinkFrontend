import { io, Socket } from 'socket.io-client';
import { getApiBaseUrl } from './api';

let socketInstance: Socket | null = null;

export function getSocketBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_SOCKET_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return getApiBaseUrl();
}

export function getRideSocket(userId?: string): Socket {
  if (!socketInstance) {
    socketInstance = io(getSocketBaseUrl(), {
      transports: ['websocket', 'polling'],
      autoConnect: true,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
      auth: userId ? { userId } : undefined,
    });
  }
  return socketInstance;
}

export function disconnectRideSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
