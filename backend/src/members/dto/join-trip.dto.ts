import { IsEnum, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { VehicleType } from '@prisma/client';

export class JoinTripDto {
  @IsString()
  @MinLength(4)
  @MaxLength(12)
  inviteCode!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  userId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(60)
  displayName!: string;

  @IsOptional()
  @IsEnum(VehicleType)
  vehicleType?: VehicleType;
}
