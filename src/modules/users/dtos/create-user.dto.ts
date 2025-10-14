import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Length,
  MaxLength,
  MinLength,
  IsStrongPassword,
} from 'class-validator';

/**
 * DTO for creating a new user. All fields are required unless otherwise specified.
 */
export class CreateUserDto {
  /**
   * User's first name. Required. 1-50 characters.
   */
  @ApiProperty({
    description: "User's first name.",
    minLength: 1,
    maxLength: 50,
    example: 'John',
  })
  @IsString()
  @IsNotEmpty()
  @Length(1, 50)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  firstName: string;

  /**
   * User's last name. Required. 1-50 characters.
   */
  @ApiProperty({
    description: "User's last name.",
    minLength: 1,
    maxLength: 50,
    example: 'Doe',
  })
  @IsString()
  @IsNotEmpty()
  @Length(1, 50)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  lastName: string;

  /**
   * User's email address. Required, must be unique and valid. Max 255 characters.
   */
  @ApiProperty({
    description: "User's email address.",
    maxLength: 255,
    example: 'john.doe@example.com',
  })
  @IsString()
  @IsNotEmpty()
  @IsEmail()
  @MaxLength(255)
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  email: string;

  /**
   * User's password. Required. 8-50 characters, must be strong (uppercase, lowercase, number, symbol).
   */
  @ApiProperty({
    description:
      "User's password. Must be strong (uppercase, lowercase, number, symbol).",
    minLength: 8,
    maxLength: 50,
    example: 'StrongPassw0rd!',
  })
  @IsString()
  @IsNotEmpty()
  @MinLength(8)
  @MaxLength(50)
  @IsStrongPassword({
    minLength: 8,
    minLowercase: 1,
    minUppercase: 1,
    minNumbers: 1,
    minSymbols: 1,
  })
  password: string;

  /**
   * Optional array of role UUIDs to assign to the user. Must be unique and not empty if provided.
   */
  @ApiPropertyOptional({
    description: 'Array of role UUIDs to assign to the user.',
    type: [String],
    example: ['b1a7e8c2-1234-4cde-8f2a-1234567890ab'],
  })
  @IsOptional()
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  roleIds?: string[];
}
