import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MemberRole, TripStatus, VehicleType } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { TripsService } from '../trips/trips.service';
import { JoinTripDto } from './dto/join-trip.dto';

@Injectable()
export class MembersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly realtime: RealtimeGateway,
    private readonly tripsService: TripsService,
  ) {}

  async joinTrip(dto: JoinTripDto) {
    const normalizedCode = dto.inviteCode.trim().toUpperCase();
    const trip = await this.prisma.trip.findUnique({
      where: { inviteCode: normalizedCode },
    });

    if (!trip) {
      throw new NotFoundException(`No trip found with invite code "${normalizedCode}"`);
    }
    if (trip.status === TripStatus.ENDED) {
      throw new BadRequestException('This trip has already ended and cannot be joined');
    }

    const defaultVehicle: VehicleType =
      dto.vehicleType ??
      (trip.vehicleType === VehicleType.MIXED ? VehicleType.MOTORCYCLE : trip.vehicleType);

    const role = trip.leadUserId === dto.userId ? MemberRole.LEAD : MemberRole.MEMBER;

    const member = await this.prisma.tripMember.upsert({
      where: {
        tripId_userId: {
          tripId: trip.id,
          userId: dto.userId,
        },
      },
      update: {
        displayName: dto.displayName.trim(),
        vehicleType: defaultVehicle,
        isActive: true,
        leftAt: null,
      },
      create: {
        tripId: trip.id,
        userId: dto.userId,
        displayName: dto.displayName.trim(),
        vehicleType: defaultVehicle,
        role,
        isActive: true,
      },
    });

    const formattedMember = {
      id: member.id,
      tripId: member.tripId,
      userId: member.userId,
      displayName: member.displayName,
      vehicleType: member.vehicleType,
      role: member.role,
      isActive: member.isActive,
      joinedAt: member.joinedAt.toISOString(),
      leftAt: null,
    };

    const fullTrip = await this.tripsService.getTripById(trip.id);
    this.realtime.emitMemberJoined(trip.id, formattedMember);
    this.realtime.emitTripUpdated(trip.id, fullTrip);

    return fullTrip;
  }

  async listMembers(tripId: string) {
    const trip = await this.prisma.trip.findUnique({
      where: { id: tripId },
      select: { id: true },
    });
    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    const members = await this.prisma.tripMember.findMany({
      where: { tripId, isActive: true },
      orderBy: [{ role: 'asc' }, { joinedAt: 'asc' }],
    });

    return members.map((m) => ({
      id: m.id,
      tripId: m.tripId,
      userId: m.userId,
      displayName: m.displayName,
      vehicleType: m.vehicleType,
      role: m.role,
      isActive: m.isActive,
      joinedAt: m.joinedAt.toISOString(),
      leftAt: m.leftAt?.toISOString() ?? null,
    }));
  }

  async leaveTrip(tripId: string, userId: string) {
    const trip = await this.prisma.trip.findUnique({ where: { id: tripId } });
    if (!trip) {
      throw new NotFoundException('Trip not found');
    }

    if (trip.leadUserId === userId && trip.status !== TripStatus.ENDED) {
      throw new BadRequestException(
        'As the lead rider, end the trip for everyone instead of leaving.',
      );
    }

    const member = await this.prisma.tripMember.findUnique({
      where: { tripId_userId: { tripId, userId } },
    });
    if (!member || !member.isActive) {
      throw new NotFoundException('Active membership not found for this trip');
    }

    await this.prisma.$transaction([
      this.prisma.liveLocation.deleteMany({ where: { memberId: member.id } }),
      this.prisma.tripMember.update({
        where: { id: member.id },
        data: {
          isActive: false,
          leftAt: new Date(),
        },
      }),
    ]);

    this.realtime.emitMemberLeft(tripId, {
      tripId,
      memberId: member.id,
      userId: member.userId,
    });

    const fullTrip = await this.tripsService.getTripById(tripId);
    this.realtime.emitTripUpdated(tripId, fullTrip);

    return { ok: true, tripId, userId };
  }
}
