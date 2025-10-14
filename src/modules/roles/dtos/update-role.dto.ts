import { ApiPropertyOptional } from '@nestjs/swagger';
import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateRoleDto } from './create-role.dto';
import { ArrayUnique, IsArray, IsOptional, IsUUID } from 'class-validator';

/**
 * DTO for updating an existing role. All fields are optional.
 * Extends CreateRoleDto (except permissionIds), but allows partial updates.
 */
export class UpdateRoleDto extends PartialType(
  OmitType(CreateRoleDto, ['permissionIds'] as const),
) {
  /**
   * Optional array of permission UUIDs to assign to the role. Must be unique if provided.
   */
  @ApiPropertyOptional({
    description: 'Array of permission UUIDs to assign to the role.',
    type: [String],
    example: ['c1b2a3d4-5678-4e9f-8a2b-1234567890cd'],
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  permissionIds?: string[];
}
