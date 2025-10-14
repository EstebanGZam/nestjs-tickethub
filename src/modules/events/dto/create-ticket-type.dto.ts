import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  MaxLength,
  IsNumber,
  IsPositive,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateTicketTypeDto {
  @ApiProperty({
    description:
      'Ticket type name (e.g., VIP, General, Preferente, Early Bird)',
    example: 'VIP',
    maxLength: 120,
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @ApiProperty({
    description: 'Ticket type description',
    example: 'VIP access with backstage pass',
    required: false,
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({
    description: 'Ticket price',
    example: 150.0,
    minimum: 0,
  })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @IsNotEmpty()
  price: number;

  @ApiProperty({
    description:
      'Available quantity of tickets for this type. ' +
      'This stock will be decremented when tickets are purchased.',
    example: 100,
    minimum: 1,
  })
  @Type(() => Number)
  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  quantity: number;
}
