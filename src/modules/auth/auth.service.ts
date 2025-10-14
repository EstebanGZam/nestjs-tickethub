import { Injectable, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dtos/register.dto';
import { ResponseUserDto } from '../users/dtos/response-user.dto';
import { User } from '../users/entities/user.entity';
import { TwoFactorAuthService } from './services/two-factor-auth.service';
import { Setup2FAResponseDto } from './dtos/setup-2fa-response.dto';

// Type for user with only 2FA-related fields (more secure)
type UserFor2FA = Pick<
  User,
  | 'id'
  | 'email'
  | 'twoFactorEnabled'
  | 'twoFactorSecret'
  | 'twoFactorBackupCodes'
>;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly twoFactorAuthService: TwoFactorAuthService,
  ) {}

  async validateUser(
    email: string,
    password: string,
  ): Promise<Omit<User, 'passwordHash'> | null> {
    const user = await this.usersService.findUserWithPasswordByEmail(email);
    if (!user) return null;
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) return null;
    const result = { ...user };
    delete (result as Partial<User>).passwordHash;
    return result;
  }

  async register(registerDto: RegisterDto): Promise<ResponseUserDto> {
    return this.usersService.create(registerDto);
  }

  async login(
    user: User,
    totpCode?: string,
  ): Promise<{
    access_token: string;
    refresh_token: string;
    requires2FA?: boolean;
  }> {
    // Check if user has 2FA enabled
    if (user.twoFactorEnabled) {
      if (!totpCode) {
        return {
          access_token: '',
          refresh_token: '',
          requires2FA: true,
        };
      }

      const isValidCode = await this.verify2FACode(user, totpCode);
      if (!isValidCode) {
        throw new BadRequestException('Invalid 2FA code');
      }
    }

    const payload = {
      sub: user.id,
      email: user.email,
      roles: (user.userRoles || []).map((ur) => ur.role.name),
    };
    const accessToken = this.jwtService.sign(payload, {
      expiresIn: '15m',
    });
    const refreshToken = this.jwtService.sign(
      { sub: user.id, email: user.email },
      { expiresIn: '7d' },
    );
    const refreshTokenHash = await bcrypt.hash(refreshToken, 12);
    await this.usersService.updateRefreshToken(user.id, refreshTokenHash);
    return {
      access_token: accessToken,
      refresh_token: refreshToken,
    };
  }

  async getUserByEmail(email: string): Promise<User | null> {
    return this.usersService.findUserWithPasswordByEmail(email);
  }

  async removeRefreshToken(userId: string): Promise<void> {
    await this.usersService.updateRefreshToken(userId, null);
  }

  /**
   * Setup 2FA for a user
   */
  async setup2FA(userId: string): Promise<Setup2FAResponseDto> {
    const user = await this.usersService.findUserFor2FA(userId);

    if (user.twoFactorEnabled) {
      throw new BadRequestException('2FA is already enabled for this user');
    }

    const secret = this.twoFactorAuthService.generateSecret();
    const qrCodeUrl = this.twoFactorAuthService.generateQrCodeUrl(
      user.email,
      secret,
    );
    const backupCodes = this.twoFactorAuthService.generateBackupCodes();

    // Store the secret temporarily (not enabled yet)
    await this.usersService.updateTwoFactorSecret(userId, secret);
    await this.usersService.updateBackupCodes(
      userId,
      this.twoFactorAuthService.encryptBackupCodes(backupCodes),
    );

    return {
      secret,
      qrCodeUrl,
      backupCodes,
    };
  }

  /**
   * Enable 2FA after verifying setup
   */
  async enable2FA(userId: string, totpCode: string): Promise<void> {
    const user = await this.usersService.findUserFor2FA(userId);

    if (user.twoFactorEnabled) {
      throw new BadRequestException('2FA is already enabled');
    }

    if (!user.twoFactorSecret) {
      throw new BadRequestException(
        '2FA setup not initiated. Please setup 2FA first',
      );
    }

    const isValid = this.twoFactorAuthService.verifyTotpCode(
      user.twoFactorSecret,
      totpCode,
    );

    if (!isValid) {
      throw new BadRequestException('Invalid TOTP code');
    }

    await this.usersService.enableTwoFactor(userId);
  }

  /**
   * Disable 2FA
   */
  async disable2FA(userId: string, totpCode: string): Promise<void> {
    const user = await this.usersService.findUserFor2FA(userId);

    if (!user.twoFactorEnabled) {
      throw new BadRequestException('2FA is not enabled');
    }

    const isValid = await this.verify2FACode(user, totpCode);
    if (!isValid) {
      throw new BadRequestException('Invalid 2FA code');
    }

    await this.usersService.disableTwoFactor(userId);
  }

  /**
   * Get user with only 2FA fields (for security)
   */
  async getUserFor2FA(userId: string): Promise<UserFor2FA> {
    return this.usersService.findUserFor2FA(userId);
  }

  /**
   * Verify 2FA code (TOTP or backup code)
   */
  async verify2FACode(user: UserFor2FA, code: string): Promise<boolean> {
    if (!user.twoFactorSecret) {
      return false;
    }

    // Check if it's a backup code
    if (this.twoFactorAuthService.isBackupCode(code)) {
      if (!user.twoFactorBackupCodes) {
        return false;
      }

      const result = this.twoFactorAuthService.verifyAndConsumeBackupCode(
        user.twoFactorBackupCodes,
        code,
      );

      if (result.isValid) {
        await this.usersService.updateBackupCodes(user.id, result.updatedCodes);
        return true;
      }
      return false;
    }

    return this.twoFactorAuthService.verifyTotpCode(user.twoFactorSecret, code);
  }
}
