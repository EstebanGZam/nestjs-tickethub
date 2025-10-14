import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, MaxLength } from 'class-validator';

/**
 * DTO for user login.
 */
export class LoginDto {
  /**
   * User's email address. Required, must be valid.
   */
  @ApiProperty({
    description: "User's email address.",
    example: 'user@example.com',
    maxLength: 255,
  })
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(255)
  email: string;

  /**
   * User's password. Required.
   */
  @ApiProperty({
    description: "User's password.",
    example: 'StrongPassw0rd!',
  })
  @IsNotEmpty()
  password: string;
}
