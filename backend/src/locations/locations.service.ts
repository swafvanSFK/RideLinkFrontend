import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { TripStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { UpdateLocationDto } from './dto/update-location.dto';

@Injectable()
export class LocationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
  ) {}

  async updateLocation(tripId: string, dto: UpdateLocationDto) {
    const trip = await this.prisma.trip.findUnique({
      where: { id: tripId },
      select: { id: true, status: true },
    });
    if (!trip) {
      throw new NotFoundException('Trip not found');
    }
    if (trip.status !== TripStatus.ACTIVE) {
      throw new BadRequestException('Locations can only be shared during an active trip');
    }

    const member = await this.prisma.tripMember.findUnique({
      where: { tripId_userId: { tripId, userId: dto.userId } },
    });
    if (!member || !member.isActive) {
      throw new NotFoundException('Active trip membership not found');
    }

    const saved = await this.prisma.liveLocation.upsert({
      where: { memberId: member.id },
      update: {
        latitude: dto.latitude,
        longitude: dto.longitude,
        heading: dto.heading ?? null,
        speed: dto.speed ?? null,
        accuracy: dto.accuracy ?? null,
      },
      create: {
        tripId,
        memberId: member.id,
        latitude: dto.latitude,
        longitude: dto.longitude,
        heading: dto.heading ?? null,
        speed: dto.speed ?? null,
        accuracy: dto.accuracy ?? null,
      },
    });

    const payload = {
      tripId,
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
    };

    this.realtime.emitLocationUpdated(tripId, payload);
    return payload;
  }

  async getLocationsForTrip(tripId: string) {
    const trip = await this.prisma.trip.findUnique({
      where: { id: tripId },
      select: { id: true },
    });
    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    const locations = await this.prisma.liveLocation.findMany({
      where: {
        tripId,
        member: { isActive: true },
      },
      include: { member: true },
    });

    return locations.map((loc) => ({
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
    }));
  }
}
