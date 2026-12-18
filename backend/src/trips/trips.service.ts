import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MemberRole, Prisma, TripStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { CreateTripDto } from './dto/create-trip.dto';
import { UpdateRouteDto } from './dto/update-route.dto';

const INVITE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

@Injectable()
export class TripsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async createTrip(dto: CreateTripDto) {
    const inviteCode = await this.generateUniqueInviteCode();

    const initialPlannedRoute =
      dto.destinationLat !== undefined && dto.destinationLng !== undefined
        ? {
            destinationName: dto.destination.trim(),
            destinationLat: dto.destinationLat,
            destinationLng: dto.destinationLng,
            coordinates: [
              {
                latitude: dto.destinationLat,
                longitude: dto.destinationLng,
              },
            ],
            updatedAt: new Date().toISOString(),
            updatedBy: dto.leadUserId,
          }
        : undefined;

    const trip = await this.prisma.trip.create({
      data: {
        name: dto.name.trim(),
        destination: dto.destination.trim(),
        destinationLat: dto.destinationLat ?? null,
        destinationLng: dto.destinationLng ?? null,
        vehicleType: dto.vehicleType,
        inviteCode,
        status: TripStatus.DRAFT,
        leadUserId: dto.leadUserId,
        plannedRoute: initialPlannedRoute as Prisma.InputJsonValue | undefined,
        members: {
          create: {
            userId: dto.leadUserId,
            displayName: dto.leadDisplayName.trim(),
            vehicleType: dto.vehicleType === 'MIXED' ? 'MOTORCYCLE' : dto.vehicleType,
            role: MemberRole.LEAD,
            isActive: true,
          },
        },
      },
      include: {
        members: {
          where: { isActive: true },
          orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
        },
        locations: {
          include: { member: true },
        },
      },
    });

    return this.formatTrip(trip);
  }

  async listTripsForUser(userId?: string) {
    const where: Prisma.TripWhereInput = userId
      ? {
          members: {
            some: {
              userId,
            },
          },
        }
      : {};

    const trips = await this.prisma.trip.findMany({
      where,
      orderBy: [{ updatedAt: 'desc' }],
      take: 30,
      include: {
        members: {
          where: { isActive: true },
          orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
        },
        locations: {
          include: { member: true },
        },
      },
    });

    return trips.map((trip) => this.formatTrip(trip));
  }

  async findByInviteCode(inviteCode: string) {
    const normalized = inviteCode.trim().toUpperCase();
    const trip = await this.prisma.trip.findUnique({
      where: { inviteCode: normalized },
      include: {
        members: {
          where: { isActive: true },
          orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
        },
        locations: {
          include: { member: true },
        },
      },
    });

    if (!trip) {
      throw new NotFoundException(`No trip found with invite code "${normalized}"`);
    }

    return this.formatTrip(trip);
  }

  async getTripById(tripId: string) {
    const trip = await this.prisma.trip.findUnique({
      where: { id: tripId },
      include: {
        members: {
          where: { isActive: true },
          orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
        },
        locations: {
          include: { member: true },
        },
      },
    });

    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    return this.formatTrip(trip);
  }

  async startTrip(tripId: string, userId: string) {
    const trip = await this.prisma.trip.findUnique({ where: { id: tripId } });
    if (!trip) {
      throw new NotFoundException('Trip not found');
    }
    if (trip.leadUserId !== userId) {
      throw new ForbiddenException('Only the lead rider can start the trip');
    }
    if (trip.status === TripStatus.ENDED) {
      throw new BadRequestException('Ended trips cannot be restarted');
    }
    if (trip.status === TripStatus.ACTIVE) {
      return this.getTripById(tripId);
    }

    await this.prisma.trip.update({
      where: { id: tripId },
      data: {
        status: TripStatus.ACTIVE,
        startedAt: new Date(),
      },
    });

    const formatted = await this.getTripById(tripId);
    this.realtime.emitTripStarted(tripId, formatted);
    this.realtime.emitTripUpdated(tripId, formatted);
    return formatted;
  }

  async endTrip(tripId: string, userId: string) {
    const trip = await this.prisma.trip.findUnique({ where: { id: tripId } });
    if (!trip) {
      throw new NotFoundException('Trip not found');
    }
    if (trip.leadUserId !== userId) {
      throw new ForbiddenException('Only the lead rider can end the trip');
    }
    if (trip.status === TripStatus.ENDED) {
      return this.getTripById(tripId);
    }

    const endedAt = new Date();

    await this.prisma.$transaction([
      this.prisma.liveLocation.deleteMany({ where: { tripId } }),
      this.prisma.trip.update({
        where: { id: tripId },
        data: {
          status: TripStatus.ENDED,
          endedAt,
        },
      }),
    ]);

    const formatted = await this.getTripById(tripId);
    this.realtime.emitTripEnded(tripId, {
      tripId,
      endedAt: endedAt.toISOString(),
    });
    this.realtime.emitTripUpdated(tripId, formatted);
    return formatted;
  }

  async updateRoute(tripId: string, dto: UpdateRouteDto) {
    const trip = await this.prisma.trip.findUnique({ where: { id: tripId } });
    if (!trip) {
      throw new NotFoundException('Trip not found');
    }
    if (trip.leadUserId !== dto.userId) {
      throw new ForbiddenException('Only the lead rider can update the planned route');
    }
    if (trip.status === TripStatus.ENDED) {
      throw new BadRequestException('Cannot update route for an ended trip');
    }

    const plannedRoute = {
      ...dto.plannedRoute,
      updatedAt: new Date().toISOString(),
      updatedBy: dto.userId,
    };

    await this.prisma.trip.update({
      where: { id: tripId },
      data: {
        destination: dto.plannedRoute.destinationName.trim(),
        destinationLat: dto.plannedRoute.destinationLat,
        destinationLng: dto.plannedRoute.destinationLng,
        plannedRoute: plannedRoute as unknown as Prisma.InputJsonValue,
      },
    });

    const formatted = await this.getTripById(tripId);
    this.realtime.emitRouteUpdated(tripId, {
      tripId,
      destination: formatted.destination,
      plannedRoute: formatted.plannedRoute,
    });
    this.realtime.emitTripUpdated(tripId, formatted);
    return formatted;
  }

  private async generateUniqueInviteCode(): Promise<string> {
    for (let attempt = 0; attempt < 10; attempt += 1) {
      let code = '';
      for (let i = 0; i < 6; i += 1) {
        const index = Math.floor(Math.random() * INVITE_ALPHABET.length);
        code += INVITE_ALPHABET[index];
      }
      const existing = await this.prisma.trip.findUnique({
        where: { inviteCode: code },
        select: { id: true },
      });
      if (!existing) {
        return code;
      }
    }
    throw new Error('Failed to generate unique invite code');
  }

  private formatTrip(
    trip: Prisma.TripGetPayload<{
      include: {
        members: true;
        locations: { include: { member: true } };
      };
    }>,
  ) {
    return {
      id: trip.id,
      name: trip.name,
      destination: trip.destination,
      destinationLat: trip.destinationLat,
      destinationLng: trip.destinationLng,
      vehicleType: trip.vehicleType,
      inviteCode: trip.inviteCode,
      status: trip.status,
      leadUserId: trip.leadUserId,
      plannedRoute: trip.plannedRoute,
      startedAt: trip.startedAt?.toISOString() ?? null,
      endedAt: trip.endedAt?.toISOString() ?? null,
      createdAt: trip.createdAt.toISOString(),
      updatedAt: trip.updatedAt.toISOString(),
      members: trip.members.map((m) => ({
        id: m.id,
        tripId: m.tripId,
        userId: m.userId,
        displayName: m.displayName,
        vehicleType: m.vehicleType,
        role: m.role,
        isActive: m.isActive,
        joinedAt: m.joinedAt.toISOString(),
        leftAt: m.leftAt?.toISOString() ?? null,
      })),
      locations: trip.locations.map((loc) => ({
        tripId: loc.tripId,
        memberId: loc.memberId,
        userId: loc.member.userId,
        displayName: loc.member.displayName,
        role: loc.member.role,
        vehicleType: loc.member.vehicleType,
        latitude: loc.latitude,
        longitude: loc.longitude,
        heading: loc.heading,
        speed: loc.speed,
        accuracy: loc.accuracy,
        updatedAt: loc.updatedAt.toISOString(),
      })),
    };
  }
}
