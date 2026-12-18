import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { JoinTripDto } from './dto/join-trip.dto';
import { LeaveTripDto } from './dto/leave-trip.dto';
import { MembersService } from './members.service';

@Controller('trips')
export class MembersController {
  constructor(private readonly membersService: MembersService) {}

  @Post('join')
  joinTrip(@Body() dto: JoinTripDto) {
    return this.membersService.joinTrip(dto);
  }

  @Get(':id/members')
  listMembers(@Param('id') id: string) {
    return this.membersService.listMembers(id);
  }

  @Post(':id/leave')
  leaveTrip(@Param('id') id: string, @Body() dto: LeaveTripDto) {
    return this.membersService.leaveTrip(id, dto.userId);
  }
}
