import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { User } from '../users/entities/user.entity';
import * as bcrypt from 'bcrypt';
import { TwoFactorAuthService } from './services/two-factor-auth.service';
import { BadRequestException } from '@nestjs/common';

// Mockear el módulo bcrypt
jest.mock('bcrypt');

// Mocks de los servicios
const mockUsersService = {
  findUserWithPasswordByEmail: jest.fn(),
  create: jest.fn(),
  updateRefreshToken: jest.fn(),
  findUserFor2FA: jest.fn(),
  updateTwoFactorSecret: jest.fn(),
  updateBackupCodes: jest.fn(),
  enableTwoFactor: jest.fn(),
  disableTwoFactor: jest.fn(),
};

const mockJwtService = {
  sign: jest.fn(),
};

const mockTwoFactorAuthService = {
  generateSecret: jest.fn(),
  generateQrCodeUrl: jest.fn(),
  generateBackupCodes: jest.fn(),
  encryptBackupCodes: jest.fn(),
  verifyTotpCode: jest.fn(),
  isBackupCode: jest.fn(),
  verifyAndConsumeBackupCode: jest.fn(),
};

// Objeto User de prueba
const mockUser: User = {
  id: '1',
  email: 'test@test.com',
  passwordHash: 'hashedPassword',
  firstName: 'Test',
  lastName: 'User',
  createdAt: new Date(),
  refreshTokenHash: null,
  isBlocked: false,
  twoFactorEnabled: false,
  twoFactorSecret: null,
  twoFactorBackupCodes: null,
  userRoles: [],
  purchases: [],
  events: [],
};

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: mockUsersService },
        { provide: JwtService, useValue: mockJwtService },
        {
          provide: TwoFactorAuthService,
          useValue: mockTwoFactorAuthService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('debería estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('validateUser', () => {
    it('debería retornar el usuario si las credenciales son válidas', async () => {
      mockUsersService.findUserWithPasswordByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      const result = await service.validateUser('test@test.com', 'password');
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { passwordHash, ...userWithoutPassword } = mockUser;
      expect(result).toEqual(userWithoutPassword);
    });
  });

  describe('login', () => {
    it('debería requerir 2FA si está habilitado y no se provee código', async () => {
      const userWith2FA = { ...mockUser, twoFactorEnabled: true };
      const result = await service.login(userWith2FA);
      expect(result.requires2FA).toBe(true);
    });

    it('debería lanzar un error si el código 2FA es inválido', async () => {
      const userWith2FA = { ...mockUser, twoFactorEnabled: true };
      mockTwoFactorAuthService.isBackupCode.mockReturnValue(false);
      mockTwoFactorAuthService.verifyTotpCode.mockReturnValue(false);

      await expect(service.login(userWith2FA, '123456')).rejects.toThrow(
        BadRequestException,
      );
    });

    it('debería hacer login con un código 2FA válido', async () => {
      const userWith2FA = {
        ...mockUser,
        twoFactorEnabled: true,
        twoFactorSecret: 'secret',
      };
      mockTwoFactorAuthService.isBackupCode.mockReturnValue(false);
      mockTwoFactorAuthService.verifyTotpCode.mockReturnValue(true);
      mockJwtService.sign.mockReturnValue('token');
      (bcrypt.hash as jest.Mock).mockResolvedValue('hashed');
      mockUsersService.updateRefreshToken.mockResolvedValue(undefined);

      const result = await service.login(userWith2FA, '123456');
      expect(result.access_token).toBeDefined();
    });
  });

  describe('setup2FA', () => {
    it('debería generar secreto, QR y códigos de respaldo', async () => {
      mockUsersService.findUserFor2FA.mockResolvedValue(mockUser);
      mockTwoFactorAuthService.generateSecret.mockReturnValue('secret');
      mockTwoFactorAuthService.generateQrCodeUrl.mockReturnValue('qr_url');
      mockTwoFactorAuthService.generateBackupCodes.mockReturnValue(['backup']);
      mockTwoFactorAuthService.encryptBackupCodes.mockReturnValue('encrypted');

      const result = await service.setup2FA(mockUser.id);

      expect(result.secret).toBe('secret');
      expect(result.qrCodeUrl).toBe('qr_url');
      expect(result.backupCodes).toEqual(['backup']);
      expect(mockUsersService.updateTwoFactorSecret).toHaveBeenCalledWith(
        mockUser.id,
        'secret',
      );
    });

    it('debería lanzar un error si 2FA ya está habilitado', async () => {
      const userWith2FA = { ...mockUser, twoFactorEnabled: true };
      mockUsersService.findUserFor2FA.mockResolvedValue(userWith2FA);
      await expect(service.setup2FA(mockUser.id)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('enable2FA', () => {
    it('debería habilitar 2FA con un código TOTP válido', async () => {
      const userWithSecret = { ...mockUser, twoFactorSecret: 'secret' };
      mockUsersService.findUserFor2FA.mockResolvedValue(userWithSecret);
      mockTwoFactorAuthService.verifyTotpCode.mockReturnValue(true);

      await service.enable2FA(mockUser.id, '123456');
      expect(mockUsersService.enableTwoFactor).toHaveBeenCalledWith(
        mockUser.id,
      );
    });

    it('debería lanzar un error si el setup no fue iniciado', async () => {
      mockUsersService.findUserFor2FA.mockResolvedValue(mockUser);
      await expect(service.enable2FA(mockUser.id, '123456')).rejects.toThrow(
        '2FA setup not initiated',
      );
    });

    it('debería lanzar un error si el código TOTP es inválido al habilitar', async () => {
      const userWithSecret = { ...mockUser, twoFactorSecret: 'secret' };
      mockUsersService.findUserFor2FA.mockResolvedValue(userWithSecret);
      mockTwoFactorAuthService.verifyTotpCode.mockReturnValue(false);

      await expect(
        service.enable2FA(mockUser.id, 'wrong-code'),
      ).rejects.toThrow('Invalid TOTP code');
    });
  });

  describe('disable2FA', () => {
    it('debería deshabilitar 2FA con un código válido', async () => {
      const userWith2FA = {
        ...mockUser,
        twoFactorEnabled: true,
        twoFactorSecret: 'secret',
      };
      mockUsersService.findUserFor2FA.mockResolvedValue(userWith2FA);
      mockTwoFactorAuthService.isBackupCode.mockReturnValue(false);
      mockTwoFactorAuthService.verifyTotpCode.mockReturnValue(true);

      await service.disable2FA(mockUser.id, '123456');
      expect(mockUsersService.disableTwoFactor).toHaveBeenCalledWith(
        mockUser.id,
      );
    });

    it('debería lanzar un error si 2FA no está habilitado', async () => {
      mockUsersService.findUserFor2FA.mockResolvedValue(mockUser);
      await expect(service.disable2FA(mockUser.id, '123456')).rejects.toThrow(
        '2FA is not enabled',
      );
    });
  });

  describe('verify2FACode', () => {
    it('debería usar y consumir un código de respaldo válido', async () => {
      const userWithBackup = {
        ...mockUser,
        twoFactorSecret: 'secret',
        twoFactorBackupCodes: '["backup1"]',
      };
      mockTwoFactorAuthService.isBackupCode.mockReturnValue(true);
      mockTwoFactorAuthService.verifyAndConsumeBackupCode.mockReturnValue({
        isValid: true,
        updatedCodes: '[]',
      });

      const isValid = await service.verify2FACode(userWithBackup, 'backup1');
      expect(isValid).toBe(true);
      expect(mockUsersService.updateBackupCodes).toHaveBeenCalledWith(
        userWithBackup.id,
        '[]',
      );
    });
  });
});
