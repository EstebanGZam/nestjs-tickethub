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
} from '@nestjs/swagger';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { LoginDto } from './dtos/login.dto';
import { RegisterDto } from './dtos/register.dto';
import { ResponseUserDto } from '../users/dtos/response-user.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';
import { User as UserDecorator } from './decorators/user.decorator';
import { Enable2FADto } from './dtos/enable-2fa.dto';
import { Verify2FADto } from './dtos/verify-2fa.dto';
import { Setup2FAResponseDto } from './dtos/setup-2fa-response.dto';
import { LoginWith2FADto } from './dtos/login-with-2fa.dto';
import type { Request } from 'express';
import { User } from '../users/entities/user.entity';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly jwtService: JwtService,
  ) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login and get JWT' })
  @ApiResponse({
    status: 200,
    description: 'JWT returned or 2FA required',
    schema: {
      oneOf: [
        {
          type: 'object',
          properties: {
            access_token: { type: 'string' },
            refresh_token: { type: 'string' },
          },
        },
        {
          type: 'object',
          properties: {
            requires2FA: { type: 'boolean' },
            message: { type: 'string' },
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

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Register a new user' })
  @ApiResponse({
    status: 201,
    description: 'User registered',
    type: ResponseUserDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'Email already in use' })
  async register(@Body() registerDto: RegisterDto): Promise<ResponseUserDto> {
    return this.authService.register(registerDto);
  }

  @Post('refresh')
  @ApiOperation({ summary: 'Refresh access token using refresh token' })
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
  @ApiOperation({ summary: 'Logout user (invalidate refresh token)' })
  @ApiResponse({ status: 200, description: 'User logged out successfully' })
  async logout(@Req() req: Request): Promise<{ message: string }> {
    const userId = (req.user as User).id;
    await this.authService.removeRefreshToken(userId);
    return { message: 'User logged out successfully' };
  }

  @Post('login-2fa')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login with 2FA code' })
  @ApiResponse({
    status: 200,
    description: 'JWT returned after successful 2FA verification',
    schema: {
      type: 'object',
      properties: {
        access_token: { type: 'string' },
        refresh_token: { type: 'string' },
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

  @Get('setup-2fa')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Setup 2FA - Generate QR code and secret' })
  @ApiResponse({
    status: 200,
    description: 'QR code and backup codes for 2FA setup',
    type: Setup2FAResponseDto,
  })
  async setup2FA(@UserDecorator() user: User): Promise<Setup2FAResponseDto> {
    return this.authService.setup2FA(user.id);
  }

  @Post('enable-2fa')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Enable 2FA after verifying TOTP code' })
  @ApiResponse({
    status: 200,
    description: '2FA enabled successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid TOTP code' })
  async enable2FA(
    @UserDecorator() user: User,
    @Body() enable2FADto: Enable2FADto,
  ): Promise<{ message: string }> {
    await this.authService.enable2FA(user.id, enable2FADto.totpCode);
    return { message: '2FA has been enabled successfully' };
  }

  @Post('disable-2fa')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Disable 2FA' })
  @ApiResponse({
    status: 200,
    description: '2FA disabled successfully',
    schema: {
      type: 'object',
      properties: {
        message: { type: 'string' },
      },
    },
  })
  @ApiBadRequestResponse({ description: 'Invalid TOTP code' })
  async disable2FA(
    @UserDecorator() user: User,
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
    @UserDecorator() user: User,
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
