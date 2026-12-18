import { IsNumber, IsOptional, IsString, Max, Min, MinLength } from 'class-validator';

export class UpdateLocationDto {
  @IsString()
  @MinLength(2)
  userId!: string;

  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude!: number;

  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude!: number;

  @IsOptional()
  @IsNumber()
  heading?: number | null;

  @IsOptional()
  @IsNumber()
  speed?: number | null;

  @IsOptional()
  @IsNumber()
  accuracy?: number | null;
}
