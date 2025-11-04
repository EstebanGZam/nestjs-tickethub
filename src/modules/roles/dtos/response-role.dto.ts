import { Exclude, Expose, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { ResponsePermissionDto } from 'src/modules/permissions/dtos/response-permission.dto';

/**
 * DTO for returning role data in API responses. Excludes sensitive fields.
 */
@Exclude()
export class ResponseRoleDto {
  /**
   * Unique identifier for the role (UUID).
   */
  @ApiProperty({
    description: 'Unique identifier for the role (UUID).',
    example: 'c1b2a3d4-5678-4e9f-8a2b-1234567890cd',
  })
  @Expose()
  id: string;

  /**
   * Name of the role.
   */
  @ApiProperty({
    description: 'Name of the role.',
    example: 'admin',
  })
  @Expose()
  name: string;

  /**
   * Optional description of the role.
   */
  @ApiProperty({
    description: 'Optional description of the role.',
    example: 'Administrator role with full permissions',
    required: false,
  })
  @Expose()
  description?: string;

  /**
   * Array of permission objects assigned to the role.
   */
  @ApiProperty({
    description: 'Array of permission objects assigned to the role.',
    type: [ResponsePermissionDto],
  })
  @Expose()
  @Type(() => ResponsePermissionDto)
  permissions: ResponsePermissionDto[];
}