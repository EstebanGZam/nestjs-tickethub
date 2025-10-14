import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
} from 'class-validator';

/**
 * DTO for creating a new role. All fields are required unless otherwise specified.
 */
export class CreateRoleDto {
  /**
   * Name of the role. Required. 1-50 characters.
   */
  @ApiProperty({
    description: 'Name of the role.',
    minLength: 1,
    maxLength: 50,
    example: 'admin',
  })
  @IsString()
  @IsNotEmpty()
  @Length(1, 50)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  name: string;

  /**
   * Optional description of the role. Max 255 characters.
   */
  @ApiPropertyOptional({
    description: 'Optional description of the role.',
    maxLength: 255,
    example: 'Administrator role with full permissions',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  description?: string;

  /**
   * Optional array of permission UUIDs to assign to the role. Must be unique and not empty if provided.
   */
  @ApiPropertyOptional({
    description: 'Array of permission UUIDs to assign to the role.',
    type: [String],
    example: ['c1b2a3d4-5678-4e9f-8a2b-1234567890cd'],
  })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  permissionIds?: string[];
}
