import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsString,
  IsInt,
  Min,
  MaxLength,
  Length,
} from 'class-validator';

export class CreateVenueDto {
  @ApiProperty({
    description: 'Venue name',
    example: 'Madison Square Garden',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  name: string;

  @ApiProperty({
    description: 'Venue address',
    example: '4 Pennsylvania Plaza, New York, NY 10001',
    maxLength: 255,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(255)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  address: string;

  @ApiProperty({
    description: 'City where the venue is located',
    example: 'New York',
    maxLength: 100,
  })
  @IsString()
  @IsNotEmpty()
  @Length(1, 100)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  city: string;

  @ApiProperty({
    description: 'Maximum capacity of the venue',
    example: 20000,
    minimum: 1,
  })
  @IsInt()
  @Min(1)
  maxCapacity: number;
}
