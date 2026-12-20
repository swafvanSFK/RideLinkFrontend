import { io, Socket } from 'socket.io-client';
import { getApiBaseUrl } from './api';
import { getFirebaseIdToken } from './firebase';

let socketInstance: Socket | null = null;

export function getSocketBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_SOCKET_URL?.trim();
  if (configured) {
    return configured.replace(/\/+$/, '');
  }
  return getApiBaseUrl();
}

export function getRideSocket(token?: string | null): Socket {
  if (!socketInstance) {
    socketInstance = io(getSocketBaseUrl(), {
      transports: ['websocket', 'polling'],
      autoConnect: false,
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
      auth: token ? { token } : undefined,
    });
  } else if (token) {
    socketInstance.auth = { token };
  }
  return socketInstance;
}

export async function connectRideSocket(): Promise<Socket> {
  const token = await getFirebaseIdToken();
  const socket = getRideSocket(token);
  if (!socket.connected) {
    socket.connect();
  }
  return socket;
}

export function disconnectRideSocket(): void {
  if (socketInstance) {
    socketInstance.disconnect();
    socketInstance = null;
  }
}
