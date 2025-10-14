import { Exclude, Expose } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for returning permission data in API responses. Excludes sensitive fields.
 */
@Exclude()
export class ResponsePermissionDto {
  /**
   * Unique identifier for the permission (UUID).
   */
  @ApiProperty({
    description: 'Unique identifier for the permission (UUID).',
    example: 'd1e2f3a4-5678-4e9f-8a2b-1234567890ef',
  })
  @Expose()
  id: string;

  /**
   * Name of the permission.
   */
  @ApiProperty({
    description: 'Name of the permission.',
    example: 'manage_users',
  })
  @Expose()
  name: string;

  /**
   * Optional description of the permission.
   */
  @ApiProperty({
    description: 'Optional description of the permission.',
    example: 'Allows management of user accounts',
    required: false,
  })
  @Expose()
  description?: string;
}
