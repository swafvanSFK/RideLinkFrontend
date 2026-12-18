import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { UpdateLocationDto } from './dto/update-location.dto';
import { LocationsService } from './locations.service';

@Controller('trips/:id/locations')
export class LocationsController {
  constructor(private readonly locationsService: LocationsService) {}

  @Post()
  updateLocation(@Param('id') tripId: string, @Body() dto: UpdateLocationDto) {
    return this.locationsService.updateLocation(tripId, dto);
  }

  @Get()
  getLocations(@Param('id') tripId: string) {
    return this.locationsService.getLocationsForTrip(tripId);
  }
}
