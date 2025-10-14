import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto';
import { ArrayUnique, IsArray, IsOptional, IsUUID } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO for updating an existing user. All fields are optional.
 * Extends CreateUserDto (except roleIds), but allows partial updates.
 */
export class UpdateUserDto extends PartialType(
  OmitType(CreateUserDto, ['roleIds'] as const),
) {
  /**
   * Optional array of role UUIDs to assign to the user. Must be unique if provided.
   */
  @ApiPropertyOptional({
    description: 'Array of role UUIDs to assign to the user.',
    type: [String],
    example: ['b1a7e8c2-1234-4cde-8f2a-1234567890ab'],
  })
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  roleIds?: string[];
}
