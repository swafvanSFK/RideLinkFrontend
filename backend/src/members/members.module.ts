import { Module } from '@nestjs/common';
import { RealtimeModule } from '../realtime/realtime.module';
import { TripsModule } from '../trips/trips.module';
import { MembersController } from './members.controller';
import { MembersService } from './members.service';

@Module({
  imports: [RealtimeModule, TripsModule],
  controllers: [MembersController],
  providers: [MembersService],
  exports: [MembersService],
})
export class MembersModule {}
