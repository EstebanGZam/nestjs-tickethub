import { Test, TestingModule } from '@nestjs/testing';
import { TwoFactorAuthService } from './two-factor-auth.service';
import { authenticator } from 'otplib';

describe('TwoFactorAuthService', () => {
  let service: TwoFactorAuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [TwoFactorAuthService],
    }).compile();

    service = module.get<TwoFactorAuthService>(TwoFactorAuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('generateSecret', () => {
    it('debería generar un secreto válido', () => {
      const secret = service.generateSecret();
      expect(typeof secret).toBe('string');
      expect(secret.length).toBeGreaterThan(10);
    });
  });

  describe('generateQrCodeUrl', () => {
    it('debería generar una URL de QR correcta', () => {
      const email = 'test@example.com';
      const secret = 'JBSWY3DPEHPK3PXP';
      const url = service.generateQrCodeUrl(email, secret);
      // The "@" symbol is URL-encoded to "%40", which is the correct behavior.
      expect(url).toContain('otpauth://totp/TicketHub:test%40example.com');
      expect(url).toContain(`secret=${secret}`);
    });
  });

  describe('verifyTotpCode', () => {
    it('debería validar un código TOTP correctamente', () => {
      const secret = authenticator.generateSecret();
      const token = authenticator.generate(secret);
      const isValid = service.verifyTotpCode(secret, token);
      expect(isValid).toBe(true);
    });

    it('debería retornar falso para un código inválido', () => {
      const secret = authenticator.generateSecret();
      const isValid = service.verifyTotpCode(secret, '000000');
      expect(isValid).toBe(false);
    });
  });

  describe('Backup Codes', () => {
    it('debería generar un array de códigos de respaldo', () => {
      const codes = service.generateBackupCodes(8);
      expect(codes).toBeInstanceOf(Array);
      expect(codes.length).toBe(8);
      expect(codes[0].length).toBe(8);
    });

    it('debería verificar y consumir un código de respaldo', () => {
      const codes = ['A1B2C3D4', 'E5F6G7H8'];
      const encrypted = service.encryptBackupCodes(codes);

      const result = service.verifyAndConsumeBackupCode(encrypted, 'A1B2C3D4');
      expect(result.isValid).toBe(true);

      const remainingCodes = service.decryptBackupCodes(result.updatedCodes);
      expect(remainingCodes).toEqual(['E5F6G7H8']);
    });

    it('debería retornar inválido si el código de respaldo no existe', () => {
      const codes = ['A1B2C3D4'];
      const encrypted = service.encryptBackupCodes(codes);
      const result = service.verifyAndConsumeBackupCode(encrypted, 'XXXX');
      expect(result.isValid).toBe(false);
    });
  });
});
