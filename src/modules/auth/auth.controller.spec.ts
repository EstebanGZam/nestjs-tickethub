import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dtos/login.dto';
import { RegisterDto } from './dtos/register.dto';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { User } from '../users/entities/user.entity';
import * as bcrypt from 'bcrypt';
import { LoginWith2FADto } from './dtos/login-with-2fa.dto';

interface AuthenticatedUser {
  id: string;
  email: string;
  roles: string[];
  permissions: string[];
}

jest.mock('bcrypt');

const mockAuthService = {
  validateUser: jest.fn(),
  login: jest.fn(),
  register: jest.fn(),
  getUserByEmail: jest.fn(),
  removeRefreshToken: jest.fn(),
  setup2FA: jest.fn(),
  enable2FA: jest.fn(),
  disable2FA: jest.fn(),
  getUserFor2FA: jest.fn(),
  verify2FACode: jest.fn(),
};

const mockJwtService = {
  verify: jest.fn(),
};

const mockUser: User = {
  id: '1',
  email: 'test@test.com',
  passwordHash: 'hashedPassword',
  firstName: 'Test',
  lastName: 'User',
  createdAt: new Date(),
  refreshTokenHash: 'hashed-refresh-token',
  isBlocked: false,
  twoFactorEnabled: false,
  twoFactorSecret: null,
  twoFactorBackupCodes: null,
  userRoles: [],
  purchases: [],
  events: [],
};

const mockAuthenticatedUser: AuthenticatedUser = {
  id: '1',
  email: 'test@test.com',
  roles: ['user'],
  permissions: ['read:events'],
};

describe('AuthController', () => {
  let controller: AuthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: mockAuthService },
        { provide: JwtService, useValue: mockJwtService },
      ],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('login', () => {
    it('should return tokens on successful login', async () => {
      const loginDto: LoginDto = {
        email: 'test@test.com',
        password: 'password',
      };
      const tokens = { access_token: 'jwt', refresh_token: 'refresh' };
      mockAuthService.validateUser.mockResolvedValue(mockUser);
      mockAuthService.login.mockResolvedValue(tokens);

      const result = await controller.login(loginDto);
      expect(result).toEqual(tokens);
    });

    it('should indicate 2FA is required if login service returns requires2FA flag', async () => {
      const loginDto: LoginDto = {
        email: 'test@test.com',
        password: 'password',
      };
      mockAuthService.validateUser.mockResolvedValue(mockUser);
      mockAuthService.login.mockResolvedValue({ requires2FA: true });

      const result = await controller.login(loginDto);
      expect(result).toEqual({
        requires2FA: true,
        message: 'Two-factor authentication is required',
      });
    });

    it('should throw BadRequestException for invalid credentials', async () => {
      const loginDto: LoginDto = {
        email: 'test@test.com',
        password: 'wrongpassword',
      };
      mockAuthService.validateUser.mockResolvedValue(null);
      await expect(controller.login(loginDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('loginWith2FA', () => {
    const loginDto: LoginWith2FADto = {
      email: 'test@test.com',
      password: 'password',
      totpCode: '123456',
    };

    it('should return tokens on successful 2FA login', async () => {
      const tokens = { access_token: 'jwt', refresh_token: 'refresh' };
      mockAuthService.validateUser.mockResolvedValue(mockUser);
      mockAuthService.login.mockResolvedValue(tokens);

      const result = await controller.loginWith2FA(loginDto);
      expect(result).toEqual(tokens);
      expect(mockAuthService.login).toHaveBeenCalledWith(
        mockUser,
        loginDto.totpCode,
      );
    });

    it('should throw BadRequestException for invalid credentials', async () => {
      mockAuthService.validateUser.mockResolvedValue(null);
      await expect(controller.loginWith2FA(loginDto)).rejects.toThrow(
        BadRequestException,
      );
    });

    it('should throw BadRequestException if login service requires 2FA again (invalid code)', async () => {
      mockAuthService.validateUser.mockResolvedValue(mockUser);
      mockAuthService.login.mockResolvedValue({ requires2FA: true });
      await expect(controller.loginWith2FA(loginDto)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('register', () => {
    it('should register a user and return user data', async () => {
      const registerDto: RegisterDto = {
        email: 'new@test.com',
        password: 'Password123!',
        firstName: 'New',
        lastName: 'User',
      };
      mockAuthService.register.mockResolvedValue({ id: '1', ...registerDto });
      await controller.register(registerDto);
      expect(mockAuthService.register).toHaveBeenCalledWith(registerDto);
    });
  });

  describe('refresh', () => {
    const refreshToken = 'valid-refresh-token';
    const newTokens = { access_token: 'new-jwt', refresh_token: 'new-refresh' };

    it('should return new tokens for a valid refresh token', async () => {
      mockJwtService.verify.mockReturnValue({ email: mockUser.email });
      mockAuthService.getUserByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(true);
      mockAuthService.login.mockResolvedValue(newTokens);
      const result = await controller.refresh(refreshToken);
      expect(result).toEqual(newTokens);
    });

    it('should throw UnauthorizedException if jwtService.verify throws', async () => {
      mockJwtService.verify.mockImplementation(() => {
        throw new Error('jwt malformed');
      });
      await expect(controller.refresh('invalid-token')).rejects.toThrow(
        new UnauthorizedException('Invalid or expired refresh token'),
      );
    });

    it('should throw UnauthorizedException if user is not found', async () => {
      mockJwtService.verify.mockReturnValue({ email: 'notfound@test.com' });
      mockAuthService.getUserByEmail.mockResolvedValue(null);
      await expect(controller.refresh('token')).rejects.toThrow(
        new UnauthorizedException('Invalid or expired refresh token'),
      );
    });

    it('should throw UnauthorizedException if user has no refresh token hash', async () => {
      const userWithoutToken = { ...mockUser, refreshTokenHash: null };
      mockJwtService.verify.mockReturnValue({ email: userWithoutToken.email });
      mockAuthService.getUserByEmail.mockResolvedValue(userWithoutToken);
      await expect(controller.refresh('some-token')).rejects.toThrow(
        new UnauthorizedException('Invalid or expired refresh token'),
      );
    });

    it('should throw UnauthorizedException if refresh token does not match', async () => {
      mockJwtService.verify.mockReturnValue({ email: mockUser.email });
      mockAuthService.getUserByEmail.mockResolvedValue(mockUser);
      (bcrypt.compare as jest.Mock).mockResolvedValue(false);
      await expect(controller.refresh('mismatched-token')).rejects.toThrow(
        new UnauthorizedException('Invalid or expired refresh token'),
      );
    });
  });

  describe('logout', () => {
    it('should call removeRefreshToken and return a success message', async () => {
      const req = { user: mockUser } as any;
      mockAuthService.removeRefreshToken.mockResolvedValue(undefined);
      const result = await controller.logout(req);
      expect(mockAuthService.removeRefreshToken).toHaveBeenCalledWith(
        mockUser.id,
      );
      expect(result).toEqual({ message: 'User logged out successfully' });
    });
  });

  describe('2FA endpoints', () => {
    it('setup2FA should call the service', async () => {
      await controller.setup2FA(mockAuthenticatedUser);
      expect(mockAuthService.setup2FA).toHaveBeenCalledWith(
        mockAuthenticatedUser.id,
      );
    });

    it('enable2FA should call the service', async () => {
      const dto = { totpCode: '123456' };
      await controller.enable2FA(mockAuthenticatedUser, dto);
      expect(mockAuthService.enable2FA).toHaveBeenCalledWith(
        mockAuthenticatedUser.id,
        dto.totpCode,
      );
    });

    it('disable2FA should call the service', async () => {
      const dto = { code: '123456' };
      await controller.disable2FA(mockAuthenticatedUser, dto);
      expect(mockAuthService.disable2FA).toHaveBeenCalledWith(
        mockAuthenticatedUser.id,
        dto.code,
      );
    });

    it('verify2FA should call the service', async () => {
      const dto = { code: '123456' };
      mockAuthService.getUserFor2FA.mockResolvedValue(mockUser);
      await controller.verify2FA(mockAuthenticatedUser, dto);
      expect(mockAuthService.verify2FACode).toHaveBeenCalledWith(
        mockUser,
        dto.code,
      );
    });
  });
});
