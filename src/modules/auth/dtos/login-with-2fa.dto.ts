import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Length, IsEmail } from 'class-validator';

/**
 * DTO for user login with optional 2FA code.
 */
export class LoginWith2FADto {
  /**
   * User's email address. Required, must be valid.
   */
  @ApiProperty({
    description: "User's email address.",
    example: 'user@example.com',
  })
  @IsEmail()
  @IsString()
  @IsNotEmpty()
  email: string;

  /**
   * User's password. Required.
   */
  @ApiProperty({
    description: "User's password.",
    example: 'StrongPassw0rd!',
  })
  @IsString()
  @IsNotEmpty()
  password: string;

  /**
   * Optional 2FA TOTP code (6-8 digits).
   */
  @ApiPropertyOptional({
    description: 'Optional 2FA TOTP code (6-8 digits).',
    minLength: 6,
    maxLength: 8,
    example: '123456',
  })
  @IsString()
  @Length(6, 8)
  totpCode?: string;
}
