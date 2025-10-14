import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';

/**
 * DTO for creating a new permission. All fields are required unless otherwise specified.
 */
export class CreatePermissionDto {
  /**
   * Name of the permission. Required. 1-50 characters.
   */
  @ApiProperty({
    description: 'Name of the permission.',
    minLength: 1,
    maxLength: 50,
    example: 'manage_users',
  })
  @IsString()
  @IsNotEmpty()
  @Length(1, 50)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  name: string;

  /**
   * Optional description of the permission. Max 255 characters.
   */
  @ApiPropertyOptional({
    description: 'Optional description of the permission.',
    maxLength: 255,
    example: 'Allows management of user accounts',
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  description?: string;
}
