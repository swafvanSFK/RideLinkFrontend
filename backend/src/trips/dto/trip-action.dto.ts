import { IsString, MinLength } from 'class-validator';

export class TripActionDto {
  @IsString()
  @MinLength(2)
  userId!: string;
}
