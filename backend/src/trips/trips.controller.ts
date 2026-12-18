import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { CreateTripDto } from './dto/create-trip.dto';
import { TripActionDto } from './dto/trip-action.dto';
import { UpdateRouteDto } from './dto/update-route.dto';
import { TripsService } from './trips.service';

@Controller('trips')
export class TripsController {
  constructor(private readonly tripsService: TripsService) {}

  @Post()
  createTrip(@Body() dto: CreateTripDto) {
    return this.tripsService.createTrip(dto);
  }

  @Get()
  listTrips(@Query('userId') userId?: string) {
    return this.tripsService.listTripsForUser(userId);
  }

  @Get('by-code/:inviteCode')
  getByInviteCode(@Param('inviteCode') inviteCode: string) {
    return this.tripsService.findByInviteCode(inviteCode);
  }

  @Get(':id')
  getTripById(@Param('id') id: string) {
    return this.tripsService.getTripById(id);
  }

  @Post(':id/start')
  startTrip(@Param('id') id: string, @Body() dto: TripActionDto) {
    return this.tripsService.startTrip(id, dto.userId);
  }

  @Post(':id/end')
  endTrip(@Param('id') id: string, @Body() dto: TripActionDto) {
    return this.tripsService.endTrip(id, dto.userId);
  }

  @Patch(':id/route')
  updateRoute(@Param('id') id: string, @Body() dto: UpdateRouteDto) {
    return this.tripsService.updateRoute(id, dto);
  }
}
