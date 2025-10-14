import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Length } from 'class-validator';

/**
 * DTO for verifying a 2FA code.
 */
export class Verify2FADto {
  /**
   * 6-8 digit code from the authenticator app or backup code.
   */
  @ApiProperty({
    description: '6-8 digit code from the authenticator app or backup code.',
    minLength: 6,
    maxLength: 8,
    example: '123456',
  })
  @IsString()
  @IsNotEmpty()
  @Length(6, 8)
  code: string;
}
