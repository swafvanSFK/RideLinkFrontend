import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { Server, Socket } from 'socket.io';
import { PrismaService } from '../prisma/prisma.service';

export interface LiveLocationPayload {
  tripId: string;
  memberId: string;
  userId: string;
  displayName: string;
  role: 'LEAD' | 'MEMBER';
  vehicleType: 'MOTORCYCLE' | 'CAR' | 'MIXED';
  latitude: number;
  longitude: number;
  heading: number | null;
  speed: number | null;
  accuracy: number | null;
  updatedAt: string;
}

@WebSocketGateway({
  cors: {
    origin: '*',
  },
})
export class RealtimeGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server!: Server;

  private readonly logger = new Logger(RealtimeGateway.name);

  constructor(private readonly prisma: PrismaService) {}

  handleConnection(client: Socket): void {
    const userId = client.handshake.auth?.userId ?? client.handshake.query?.userId;
    this.logger.debug(`Socket connected: ${client.id} (userId=${String(userId ?? 'unknown')})`);
  }

  handleDisconnect(client: Socket): void {
    this.logger.debug(`Socket disconnected: ${client.id}`);
  }

  @SubscribeMessage('trip:join')
  async handleJoinRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { tripId: string; userId?: string },
  ): Promise<{ ok: boolean; room?: string; error?: string }> {
    if (!payload?.tripId) {
      return { ok: false, error: 'tripId is required' };
    }
    const room = this.roomName(payload.tripId);
    await client.join(room);
    return { ok: true, room };
  }

  @SubscribeMessage('trip:leave')
  async handleLeaveRoom(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: { tripId: string },
  ): Promise<{ ok: boolean }> {
    if (payload?.tripId) {
      await client.leave(this.roomName(payload.tripId));
    }
    return { ok: true };
  }

  @SubscribeMessage('location:update')
  async handleSocketLocationUpdate(
    @MessageBody()
    payload: {
      tripId: string;
      userId: string;
      latitude: number;
      longitude: number;
      heading?: number | null;
      speed?: number | null;
      accuracy?: number | null;
    },
  ): Promise<{ ok: boolean; error?: string }> {
    if (!payload?.tripId || !payload?.userId) {
      return { ok: false, error: 'tripId and userId are required' };
    }
    if (typeof payload.latitude !== 'number' || typeof payload.longitude !== 'number') {
      return { ok: false, error: 'Valid latitude and longitude are required' };
    }

    const trip = await this.prisma.trip.findUnique({
      where: { id: payload.tripId },
      select: { id: true, status: true },
    });
    if (!trip || trip.status !== 'ACTIVE') {
      return { ok: false, error: 'Trip is not active' };
    }

    const member = await this.prisma.tripMember.findUnique({
      where: { tripId_userId: { tripId: payload.tripId, userId: payload.userId } },
    });
    if (!member || !member.isActive) {
      return { ok: false, error: 'User is not an active member of this trip' };
    }

    const saved = await this.prisma.liveLocation.upsert({
      where: { memberId: member.id },
      update: {
        latitude: payload.latitude,
        longitude: payload.longitude,
        heading: payload.heading ?? null,
        speed: payload.speed ?? null,
        accuracy: payload.accuracy ?? null,
      },
      create: {
        tripId: payload.tripId,
        memberId: member.id,
        latitude: payload.latitude,
        longitude: payload.longitude,
        heading: payload.heading ?? null,
        speed: payload.speed ?? null,
        accuracy: payload.accuracy ?? null,
      },
    });

    this.emitLocationUpdated(payload.tripId, {
      tripId: payload.tripId,
      memberId: member.id,
      userId: member.userId,
      displayName: member.displayName,
      role: member.role,
      vehicleType: member.vehicleType,
      latitude: saved.latitude,
      longitude: saved.longitude,
      heading: saved.heading,
      speed: saved.speed,
      accuracy: saved.accuracy,
      updatedAt: saved.updatedAt.toISOString(),
    });

    return { ok: true };
  }

  emitTripUpdated(tripId: string, trip: unknown): void {
    this.server.to(this.roomName(tripId)).emit('trip:updated', trip);
  }

  emitTripStarted(tripId: string, trip: unknown): void {
    this.server.to(this.roomName(tripId)).emit('trip:started', trip);
  }

  emitTripEnded(tripId: string, payload: { tripId: string; endedAt: string }): void {
    this.server.to(this.roomName(tripId)).emit('trip:ended', payload);
  }

  emitMemberJoined(tripId: string, member: unknown): void {
    this.server.to(this.roomName(tripId)).emit('member:joined', member);
  }

  emitMemberLeft(
    tripId: string,
    payload: { tripId: string; memberId: string; userId: string },
  ): void {
    this.server.to(this.roomName(tripId)).emit('member:left', payload);
  }

  emitLocationUpdated(tripId: string, location: LiveLocationPayload): void {
    this.server.to(this.roomName(tripId)).emit('location:updated', location);
  }

  emitRouteUpdated(tripId: string, payload: { tripId: string; plannedRoute: unknown; destination: string }): void {
    this.server.to(this.roomName(tripId)).emit('route:updated', payload);
  }

  private roomName(tripId: string): string {
    return `trip:${tripId}`;
  }
}
