import { ApiProperty } from '@nestjs/swagger';
/**
 * DTO for the response after setting up 2FA.
 */
export class Setup2FAResponseDto {
  /**
   * The shared secret for the authenticator app.
   */
  @ApiProperty({
    description: 'The shared secret for the authenticator app.',
    example: 'JBSWY3DPEHPK3PXP',
  })
  secret: string;

  /**
   * The URL for the QR code to scan in the authenticator app.
   */
  @ApiProperty({
    description: 'The URL for the QR code to scan in the authenticator app.',
    example:
      'otpauth://totp/TicketHub:user@example.com?secret=JBSWY3DPEHPK3PXP&issuer=TicketHub',
  })
  qrCodeUrl: string;

  /**
   * Array of backup codes for 2FA recovery.
   */
  @ApiProperty({
    description: 'Array of backup codes for 2FA recovery.',
    type: [String],
    example: ['12345678', '23456789'],
  })
  backupCodes: string[];
}
