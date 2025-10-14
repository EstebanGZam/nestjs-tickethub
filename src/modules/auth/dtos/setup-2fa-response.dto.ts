export class Setup2FAResponseDto {
  secret: string;

  qrCodeUrl: string;

  backupCodes: string[];
}
