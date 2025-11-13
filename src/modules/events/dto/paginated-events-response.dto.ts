import { ApiProperty } from '@nestjs/swagger';
import { ResponseEventDto } from './response-event.dto';

export class PaginationMetaDto {
  @ApiProperty({
    description: 'Current page number',
    example: 1,
  })
  currentPage: number;

  @ApiProperty({
    description: 'Number of items per page',
    example: 10,
  })
  itemsPerPage: number;

  @ApiProperty({
    description: 'Total number of items',
    example: 45,
  })
  totalItems: number;

  @ApiProperty({
    description: 'Total number of pages',
    example: 5,
  })
  totalPages: number;
}

export class PaginatedEventsResponseDto {
  @ApiProperty({
    description: 'List of events',
    type: [ResponseEventDto],
  })
  data: ResponseEventDto[];

  @ApiProperty({
    description: 'Pagination metadata',
    type: PaginationMetaDto,
  })
  meta: PaginationMetaDto;
}
