import { IsEnum, IsNumber, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';
import { VehicleType } from '@prisma/client';

export class CreateTripDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  destination!: string;

  @IsOptional()
  @IsNumber()
  destinationLat?: number;

  @IsOptional()
  @IsNumber()
  destinationLng?: number;

  @IsEnum(VehicleType)
  vehicleType!: VehicleType;

  @IsString()
  @MinLength(2)
  @MaxLength(80)
  leadUserId!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(60)
  leadDisplayName!: string;
}
