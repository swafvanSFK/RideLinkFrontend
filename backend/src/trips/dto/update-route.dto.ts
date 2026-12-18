import { Type } from 'class-transformer';
import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
} from 'class-validator';

export class RouteCoordinateDto {
  @IsNumber()
  latitude!: number;

  @IsNumber()
  longitude!: number;
}

export class PlannedRouteDto {
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  destinationName!: string;

  @IsNumber()
  destinationLat!: number;

  @IsNumber()
  destinationLng!: number;

  @IsOptional()
  @IsNumber()
  originLat?: number;

  @IsOptional()
  @IsNumber()
  originLng?: number;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => RouteCoordinateDto)
  coordinates!: RouteCoordinateDto[];

  @IsOptional()
  @IsNumber()
  distanceKm?: number;

  @IsOptional()
  @IsNumber()
  durationMinutes?: number;
}

export class UpdateRouteDto {
  @IsString()
  @MinLength(2)
  userId!: string;

  @ValidateNested()
  @Type(() => PlannedRouteDto)
  plannedRoute!: PlannedRouteDto;
}
