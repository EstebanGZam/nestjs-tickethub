import {
  Controller,
  Post,
  Body,
  HttpCode,
  HttpStatus,
  BadRequestException,
  UnauthorizedException,
  UseGuards,
  Req,
  Get,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiUnauthorizedResponse,
  ApiBearerAuth,
  ApiBody,
} from '@nestjs/swagger';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { LoginDto } from './dtos/login.dto';
import { RegisterDto } from './dtos/register.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { User as UserDecorator } from './decorators/user.decorator';
import { Enable2FADto } from './dtos/enable-2fa.dto';
import { Verify2FADto } from './dtos/verify-2fa.dto';
import { Setup2FAResponseDto } from './dtos/setup-2fa-response.dto';
import { LoginWith2FADto } from './dtos/login-with-2fa.dto';
import type { Request } from 'express';
import { User } from '../users/entities/user.entity';
import { ProfileResponseDto } from './dtos/profile-response.dto'; // <-- Added

interface RequestWithUser extends Request {
  user: User;
}

// Helper Type for the authenticated user from JWT Strategy
interface AuthenticatedUser {
  id: string;
  email: string;
  roles: string[];
  permissions: string[];
}

/**
 * Controller for authentication, registration, JWT, and 2FA endpoints.
 *
 * All endpoints are fully documented with Swagger and JSDoc for clarity and best practices.
 */
@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly jwtService: JwtService,
  ) {}

  /**
   * Login with email and password. If 2FA is enabled, returns requires2FA flag.
   * @param loginDto - Login credentials
   * @returns JWT tokens or 2FA required response
   */
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login and get JWT' })
  @ApiBody({
    type: LoginDto,
    description: 'User login credentials',
    examples: {
      basic: {
        summary: 'Basic login',
        value: { email: 'user@example.com', password: 'StrongPassw0rd!' },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'JWT returned or 2FA required',
    schema: {
      oneOf: [
        {
          type: 'object',
          properties: {
            access_token: { type: 'string', example: 'jwt.token.here' },
            refresh_token: { type: 'string', example: 'refresh.token.here' },
          },
        },
        {
          type: 'object',
          properties: {
            requires2FA: { type: 'boolean', example: true },
            message: {
              type: 'string',
              example: 'Two-factor authentication is required',
            },
          },
        },
      ],
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid credentials' })
  async login(
    @Body() loginDto: LoginDto,
  ): Promise<
    | { access_token: string; refresh_token: string }
    | { requires2FA: boolean; message: string }
  > {
    const user = await this.authService.validateUser(
      loginDto.email,
      loginDto.password,
    );
    if (!user) {
      throw new BadRequestException('Invalid credentials');
    }

    const result = await this.authService.login(user as User);

    // If 2FA is required, return appropriate response
    if (result.requires2FA) {
      return {
        requires2FA: true,
        message: 'Two-factor authentication is required',
      };
    }

    return {
      access_token: result.access_token,
      refresh_token: result.refresh_token,
    };
  }

  /**
   * Register a new user and automatically log them in.
   * All fields are required unless otherwise specified.
   * @param registerDto - Registration data
   * @returns JWT tokens for the newly registered user
   */
  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new user and receive JWT tokens' })
  @ApiBody({
    type: RegisterDto,
    description: 'User registration data',
    examples: {
      basic: {
        summary: 'Basic registration',
        value: {
          firstName: 'John',
          lastName: 'Doe',
          email: 'john.doe@example.com',
          password: 'StrongPassw0rd!',
        },
      },
      withRoles: {
        summary: 'Registration with roles',
        value: {
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'jane.smith@example.com',
          password: 'AnotherPassw0rd!',
          roleIds: ['b1a7e8c2-1234-4cde-8f2a-1234567890ab'],
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'User registered successfully and logged in',
    schema: {
      type: 'object',
      properties: {
        access_token: { type: 'string', example: 'jwt.token.here' },
        refresh_token: { type: 'string', example: 'refresh.token.here' },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'Email already in use' })
  async register(
    @Body() registerDto: RegisterDto,
  ): Promise<{ access_token: string; refresh_token: string }> {
    return this.authService.register(registerDto);
  }

  /**
   * Refresh JWT access and refresh tokens using a valid refresh token.
   * @param refreshToken - The refresh token
   * @returns New access and refresh tokens
   * @throws UnauthorizedException if token is invalid or expired
   */
  @Post('refresh')
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        refresh_token: {
          type: 'string',
          example: 'refresh.token.here',
        },
      },
      required: ['refresh_token'],
    },
    description: 'Refresh token payload',
  })
  @ApiResponse({ status: 200, description: 'Tokens refreshed' })
  @ApiUnauthorizedResponse({ description: 'Invalid or expired refresh token' })
  async refresh(
    @Body('refresh_token') refreshToken: string,
  ): Promise<{ access_token: string; refresh_token: string }> {
    try {
      const payload = this.jwtService.verify<{ email: string }>(refreshToken);
      const user = await this.authService.getUserByEmail(payload.email);
      if (!user || !user.refreshTokenHash) {
        throw new UnauthorizedException('Invalid refresh token');
      }
      const isValid = await bcrypt.compare(refreshToken, user.refreshTokenHash);
      if (!isValid) {
        throw new UnauthorizedException('Invalid refresh token');
      }
      return this.authService.login(user);
    } catch {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
  }

  @Post('logout')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth() // <-- Added for Swagger
  @ApiOperation({ summary: 'Logout user (invalidate refresh token)' })
  @ApiResponse({ status: 200, description: 'User logged out successfully' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' }) // <-- Added for Swagger
  async logout(@Req() req: RequestWithUser): Promise<{ message: string }> {
    const userId = req.user.id;
    await this.authService.removeRefreshToken(userId);
    return { message: 'User logged out successfully' };
  }

  /**
   * Login with email, password, and 2FA code (if required).
   * @param loginWith2FADto - Login credentials and 2FA code
   * @returns JWT tokens if successful
   * @throws BadRequestException if credentials or 2FA code are invalid
   */
  @Post('login-2fa')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with 2FA code' })
  @ApiBody({
    type: LoginWith2FADto,
    description: 'User login credentials with optional 2FA code',
    examples: {
      with2fa: {
        summary: 'Login with 2FA',
        value: {
          email: 'user@example.com',
          password: 'StrongPassw0rd!',
          totpCode: '123456',
        },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: 'JWT returned after successful 2FA verification',
    schema: {
      type: 'object',
      properties: {
        access_token: { type: 'string', example: 'jwt.token.here' },
        refresh_token: { type: 'string', example: 'refresh.token.here' },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid credentials or 2FA code' })
  async loginWith2FA(
    @Body() loginWith2FADto: LoginWith2FADto,
  ): Promise<{ access_token: string; refresh_token: string }> {
    const user = await this.authService.validateUser(
      loginWith2FADto.email,
      loginWith2FADto.password,
    );
    if (!user) {
      throw new BadRequestException('Invalid credentials');
    }

    const result = await this.authService.login(
      user as User,
      loginWith2FADto.totpCode,
    );

    if (result.requires2FA) {
      throw new BadRequestException('Invalid 2FA code');
    }

    return {
      access_token: result.access_token,
      refresh_token: result.refresh_token,
    };
  }

  /**
   * NEW ENDPOINT
   * Gets the full profile (with nested roles and permissions) of the currently authenticated user.
   * This is the endpoint the frontend should use to populate the AuthStore.
   */
  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get current user profile with full roles/permissions',
  })
  @ApiResponse({
    status: 200,
    description: 'User profile retrieved successfully',
    type: ProfileResponseDto, // Use the new DTO
  })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  async getFullProfile(
    @UserDecorator() user: AuthenticatedUser,
  ): Promise<ProfileResponseDto> {
    return this.authService.getFullUserProfile(user.id);
  }

  @Get('setup-2fa')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Setup 2FA - Generate QR code and secret' })
  @ApiResponse({
    status: 200,
    description: 'QR code and backup codes for 2FA setup',
    type: Setup2FAResponseDto,
  })
  async setup2FA(
    @UserDecorator() user: AuthenticatedUser,
  ): Promise<Setup2FAResponseDto> {
    return this.authService.setup2FA(user.id);
  }

  /**
   * Enable 2FA for the authenticated user after verifying the TOTP code.
   * @param user - Authenticated user
   * @param enable2FADto - DTO with TOTP code
   * @returns Success message
   * @throws BadRequestException if code is invalid
   */
  @Post('enable-2fa')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enable 2FA after verifying TOTP code' })
  @ApiBody({
    type: Enable2FADto,
    description: 'TOTP code from authenticator app',
    examples: {
      enable: {
        summary: 'Enable 2FA',
        value: { totpCode: '123456' },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: '2FA enabled successfully',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: '2FA has been enabled successfully',
        },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid TOTP code' })
  async enable2FA(
    @UserDecorator() user: AuthenticatedUser,
    @Body() enable2FADto: Enable2FADto,
  ): Promise<{ message: string }> {
    await this.authService.enable2FA(user.id, enable2FADto.totpCode);
    return { message: '2FA has been enabled successfully' };
  }

  /**
   * Disable 2FA for the authenticated user after verifying the TOTP or backup code.
   * @param user - Authenticated user
   * @param verify2FADto - DTO with code
   * @returns Success message
   * @throws BadRequestException if code is invalid
   */
  @Post('disable-2fa')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Disable 2FA' })
  @ApiBody({
    type: Verify2FADto,
    description: 'TOTP or backup code to disable 2FA',
    examples: {
      disable: {
        summary: 'Disable 2FA',
        value: { code: '123456' },
      },
      backup: {
        summary: 'Disable 2FA with backup code',
        value: { code: 'A1B2C3D4' },
      },
    },
  })
  @ApiResponse({
    status: 200,
    description: '2FA disabled successfully',
    schema: {
      type: 'object',
      properties: {
        message: {
          type: 'string',
          example: '2FA has been disabled successfully',
        },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid TOTP code' })
  async disable2FA(
    @UserDecorator() user: AuthenticatedUser,
    @Body() verify2FADto: Verify2FADto,
  ): Promise<{ message: string }> {
    await this.authService.disable2FA(user.id, verify2FADto.code);
    return { message: '2FA has been disabled successfully' };
  }

  @Post('verify-2fa')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Verify 2FA code (for testing purposes)' })
  @ApiResponse({
    status: 200,
    description: '2FA code verification result',
    schema: {
      type: 'object',
      properties: {
        isValid: { type: 'boolean' },
      },
    },
  })
  async verify2FA(
    @UserDecorator() user: AuthenticatedUser,
    @Body() verify2FADto: Verify2FADto,
  ): Promise<{ isValid: boolean }> {
    const userFor2FA = await this.authService.getUserFor2FA(user.id);
    const isValid = await this.authService.verify2FACode(
      userFor2FA,
      verify2FADto.code,
    );
    return { isValid };
  }
}
