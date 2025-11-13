import { ApiProperty } from '@nestjs/swagger';
import { IsArray, IsEnum, IsNotEmpty, IsUUID } from 'class-validator';
import { TicketStatus } from '../enums/ticket-status.enum';

export class BulkUpdateTicketStatusDto {
  @ApiProperty({
    description: 'Array of ticket IDs to update',
    example: [
      '123e4567-e89b-12d3-a456-426614174000',
      '123e4567-e89b-12d3-a456-426614174001',
    ],
  })
  @IsArray()
  @IsUUID('4', { each: true })
  @IsNotEmpty()
  ticketIds: string[];

  @ApiProperty({
    description: 'New status to apply to all tickets',
    enum: TicketStatus,
    example: TicketStatus.PENDING_REFUND,
  })
  @IsEnum(TicketStatus)
  @IsNotEmpty()
  status: TicketStatus;
}
