import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { JwtService } from '@nestjs/jwt';
import { LoginDto } from './dtos/login.dto';
import { RegisterDto } from './dtos/register.dto';
import { BadRequestException, UnauthorizedException } from '@nestjs/common';
import { User } from '../users/entities/user.entity';
import * as bcrypt from 'bcrypt';
import { Request } from 'express';

jest.mock('bcrypt');

const mockAuthService = {
  validateUser: jest.fn(),
  login: jest.fn(),
  register: jest.fn(),
  getUserByEmail: jest.fn(),
  removeRefreshToken: jest.fn(),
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
  userRoles: [],
  purchases: [],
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
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { passwordHash: _, ...userWithoutPassword } = mockUser;
      const tokens = { access_token: 'jwt', refresh_token: 'refresh' };
      mockAuthService.validateUser.mockResolvedValue(userWithoutPassword);
      mockAuthService.login.mockResolvedValue(tokens);
      const result = await controller.login(loginDto);
      expect(result).toEqual(tokens);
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
    it('should return new tokens for a valid refresh token', async () => {
      const refreshToken = 'valid-refresh-token';
      const newTokens = {
        access_token: 'new-jwt',
        refresh_token: 'new-refresh',
      };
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
      const req = { user: { id: 'user-id' } } as unknown as Request;
      mockAuthService.removeRefreshToken.mockResolvedValue(undefined);
      const result = await controller.logout(req);
      expect(mockAuthService.removeRefreshToken).toHaveBeenCalledWith(
        'user-id',
      );
      expect(result).toEqual({ message: 'User logged out successfully' });
    });
  });
});
