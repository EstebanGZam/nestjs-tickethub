import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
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
}
