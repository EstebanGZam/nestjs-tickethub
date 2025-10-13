import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class ResponseEventCategoryDto {
  @ApiProperty({
    description: 'Event category unique identifier',
    example: '123e4567-e89b-12d3-a456-426614174000',
  })
  @Expose()
  id: string;

  @ApiProperty({
    description: 'Event category name',
    example: 'Concert',
  })
  @Expose()
  name: string;

  @ApiProperty({
    description: 'Event category description',
    example: 'Live music performances and concerts',
    required: false,
  })
  @Expose()
  description?: string;

  @ApiProperty({
    description: 'Date when the category was created',
    example: '2025-01-15T10:30:00Z',
  })
  @Expose()
  createdAt: Date;

  @ApiProperty({
    description: 'Date when the category was last updated',
    example: '2025-01-15T10:30:00Z',
  })
  @Expose()
  updatedAt: Date;
}
