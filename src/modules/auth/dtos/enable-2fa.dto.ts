import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsNotEmpty, Length } from 'class-validator';

/**
 * DTO for enabling 2FA with a TOTP code.
 */
export class Enable2FADto {
  /**
   * 6-digit TOTP code from the authenticator app.
   */
  @ApiProperty({
    description: '6-digit TOTP code from the authenticator app.',
    minLength: 6,
    maxLength: 6,
    example: '123456',
  })
  @IsString()
  @IsNotEmpty()
  @Length(6, 6)
  totpCode: string;
}
