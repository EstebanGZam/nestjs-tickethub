import { Injectable } from '@nestjs/common';
import { authenticator } from 'otplib';
import * as qrcode from 'qrcode';
import * as crypto from 'crypto';

/**
 * Service for handling Two-Factor Authentication (2FA) operations, including TOTP and backup codes.
 *
 * Provides methods to generate and verify secrets, QR codes, TOTP codes, and backup codes for secure user authentication.
 */
@Injectable()
export class TwoFactorAuthService {
  /**
   * Application name used for QR code and authenticator apps.
   */
  private readonly appName = 'TicketHub';

  /**
   * Generates a new secret for 2FA (TOTP).
   * @returns {string} A new base32 secret string.
   */
  generateSecret(): string {
    return authenticator.generateSecret();
  }

  /**
   * Generates a QR code URL for authenticator apps (otpauth:// format).
   * @param email - User's email address
   * @param secret - The TOTP secret
   * @returns {string} otpauth:// URL for QR code
   */
  generateQrCodeUrl(email: string, secret: string): string {
    return authenticator.keyuri(email, this.appName, secret);
  }

  /**
   * Generates a QR code as a data URL for embedding in web/mobile apps.
   * @param otpauthUrl - The otpauth:// URL
   * @returns {Promise<string>} Data URL for the QR code image
   */
  async generateQrCodeDataUrl(otpauthUrl: string): Promise<string> {
    return qrcode.toDataURL(otpauthUrl);
  }

  /**
   * Verifies a TOTP code against a secret.
   * @param secret - The TOTP secret
   * @param code - The code provided by the user
   * @returns {boolean} True if valid, false otherwise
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
   * Generates backup codes for emergency access (e.g., if user loses authenticator app).
   * @param count - Number of backup codes to generate (default: 5)
   * @returns {string[]} Array of backup codes (8-character hex strings)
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
   * Encrypts backup codes for storage (simple JSON stringify).
   * @param codes - Array of backup codes
   * @returns {string} Encrypted (stringified) backup codes
   */
  encryptBackupCodes(codes: string[]): string {
    return JSON.stringify(codes);
  }

  /**
   * Decrypts backup codes from storage (simple JSON parse).
   * @param encryptedCodes - Stringified backup codes
   * @returns {string[]} Array of backup codes
   */
  decryptBackupCodes(encryptedCodes: string): string[] {
    try {
      return JSON.parse(encryptedCodes) as string[];
    } catch {
      return [];
    }
  }

  /**
   * Verifies a backup code and removes it from the list if valid.
   * @param encryptedBackupCodes - Stringified backup codes
   * @param providedCode - Code provided by the user
   * @returns {{ isValid: boolean; updatedCodes: string }}
   *   isValid: true if code is valid, false otherwise
   *   updatedCodes: new encrypted backup codes (with used code removed)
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
   * Checks if a code is a backup code (8 hex chars) vs a TOTP code (6 digits).
   * @param code - Code to check
   * @returns {boolean} True if backup code, false if TOTP
   */
  isBackupCode(code: string): boolean {
    return code.length === 8 && /^[A-F0-9]+$/i.test(code);
  }
}
