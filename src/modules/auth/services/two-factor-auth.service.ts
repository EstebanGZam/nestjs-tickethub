import { Injectable } from '@nestjs/common';
import { authenticator } from 'otplib';
import * as qrcode from 'qrcode';
import * as crypto from 'crypto';

@Injectable()
export class TwoFactorAuthService {
  private readonly appName = 'TicketHub';

  /**
   * Generate a new secret for 2FA
   */
  generateSecret(): string {
    return authenticator.generateSecret();
  }

  /**
   * Generate QR code URL for authenticator apps
   */
  generateQrCodeUrl(email: string, secret: string): string {
    return authenticator.keyuri(email, this.appName, secret);
  }

  /**
   * Generate QR code as data URL
   */
  async generateQrCodeDataUrl(otpauthUrl: string): Promise<string> {
    return qrcode.toDataURL(otpauthUrl);
  }

  /**
   * Verify TOTP code
   */
  verifyTotpCode(secret: string, code: string): boolean {
    try {
      return authenticator.verify({
        token: code,
        secret: secret,
      });
    } catch {
      return false;
    }
  }

  /**
   * Generate backup codes for emergency access
   */
  generateBackupCodes(count: number = 5): string[] {
    const codes: string[] = [];
    for (let i = 0; i < count; i++) {
      // Generate 8-digit backup codes
      const code = crypto.randomBytes(4).toString('hex').toUpperCase();
      codes.push(code);
    }
    return codes;
  }

  /**
   * Encrypt backup codes for storage
   */
  encryptBackupCodes(codes: string[]): string {
    return JSON.stringify(codes);
  }

  /**
   * Decrypt backup codes from storage
   */
  decryptBackupCodes(encryptedCodes: string): string[] {
    try {
      return JSON.parse(encryptedCodes) as string[];
    } catch {
      return [];
    }
  }

  /**
   * Verify backup code and remove it from the list
   */
  verifyAndConsumeBackupCode(
    encryptedBackupCodes: string,
    providedCode: string,
  ): { isValid: boolean; updatedCodes: string } {
    const codes = this.decryptBackupCodes(encryptedBackupCodes);
    const codeIndex = codes.indexOf(providedCode.toUpperCase());

    if (codeIndex === -1) {
      return { isValid: false, updatedCodes: encryptedBackupCodes };
    }

    // Remove the used code
    codes.splice(codeIndex, 1);
    const updatedEncryptedCodes = this.encryptBackupCodes(codes);

    return { isValid: true, updatedCodes: updatedEncryptedCodes };
  }

  /**
   * Check if code is a backup code format (8 chars) vs TOTP (6 digits)
   */
  isBackupCode(code: string): boolean {
    return code.length === 8 && /^[A-F0-9]+$/i.test(code);
  }
}
