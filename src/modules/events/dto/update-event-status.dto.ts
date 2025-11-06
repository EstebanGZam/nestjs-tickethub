import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty, IsOptional, IsString } from 'class-validator';
import { EventStatus } from '../enums/event-status.enum';

export class UpdateEventStatusDto {
  @ApiProperty({
    description: 'New event status',
    enum: EventStatus,
    example: EventStatus.ACTIVE,
  })
  @IsEnum(EventStatus)
  @IsNotEmpty()
  status: EventStatus;

  @ApiPropertyOptional({
    description:
      'Comment explaining the status change (required for REJECTED, SUSPENDED, and CANCELLED states)',
    example: 'Event does not meet platform guidelines',
  })
  @IsOptional()
  @IsString()
  comment?: string;
}
