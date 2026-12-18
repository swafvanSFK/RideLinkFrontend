import { IsString, MinLength } from 'class-validator';

export class LeaveTripDto {
  @IsString()
  @MinLength(2)
  userId!: string;
}
