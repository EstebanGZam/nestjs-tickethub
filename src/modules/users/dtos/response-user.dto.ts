import { Exclude, Expose, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { ResponseRoleDto } from '../../roles/dtos/response-role.dto';

/**
 * DTO for returning user data in API responses. Excludes sensitive fields.
 */
@Exclude()
export class ResponseUserDto {
  /**
   * Unique identifier for the user (UUID).
   */
  @ApiProperty({
    description: 'Unique identifier for the user (UUID).',
    example: 'b1a7e8c2-1234-4cde-8f2a-1234567890ab',
  })
  @Expose()
  id: string;

  /**
   * User's first name.
   */
  @ApiProperty({
    description: "User's first name.",
    example: 'John',
  })
  @Expose()
  firstName: string;

  /**
   * User's last name.
   */
  @ApiProperty({
    description: "User's last name.",
    example: 'Doe',
  })
  @Expose()
  lastName: string;

  /**
   * User's email address.
   */
  @ApiProperty({
    description: "User's email address.",
    example: 'john.doe@example.com',
  })
  @Expose()
  email: string;

  /**
   * Date and time when the user was created.
   */
  @ApiProperty({
    description: 'Date and time when the user was created.',
    example: '2025-10-13T12:34:56.789Z',
    type: String,
    format: 'date-time',
  })
  @Expose()
  createdAt: Date;

  /**
   * Indicates if the user account is blocked.
   */
  @ApiProperty({
    description: 'Indicates if the user account is blocked.',
    example: false,
  })
  @Expose()
  isBlocked: boolean;

  /**
   * Array of role UUIDs assigned to the user.
   */
  @ApiProperty({
    description: 'Array of role UUIDs assigned to the user.',
    type: [String],
    example: ['b1a7e8c2-1234-4cde-8f2a-1234567890ab'],
  })
  @Expose()
  roleIds: string[];

  /**
   * Array of roles with detailed information (id, name, description, permissions).
   */
  @ApiProperty({
    description:
      'Array of roles with detailed information (id, name, description, permissions).',
    type: [ResponseRoleDto],
    required: false,
  })
  @Expose()
  @Type(() => ResponseRoleDto)
  roles?: ResponseRoleDto[];
}
