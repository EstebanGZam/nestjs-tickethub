import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ForbiddenException, // <-- Added for blocked users
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dtos/register.dto';
import { User } from '../users/entities/user.entity';
import { TwoFactorAuthService } from './services/two-factor-auth.service';
import { Setup2FAResponseDto } from './dtos/setup-2fa-response.dto';
// No es necesario importar UserMapper si no se usa
// import { UserMapper } from '../users/mappers/user.mapper';
import { plainToInstance } from 'class-transformer'; // <-- Added
import { ProfileResponseDto } from './dtos/profile-response.dto'; // <-- Added
import { ProfileRoleDto } from './dtos/profile-role.dto'; // <-- Added
import { ProfilePermissionDto } from './dtos/profile-permission.dto'; // <-- Added

// Type for user with only 2FA-related fields (more secure)
type UserFor2FA = Pick<
  User,
  | 'id'
  | 'email'
  | 'twoFactorEnabled'
  | 'twoFactorSecret'
  | 'twoFactorBackupCodes'
>;

/**
 * Service responsible for authentication, registration, JWT management, and two-factor authentication (2FA).
 *
 * Handles user validation, login, registration, token issuance, and 2FA setup/verification.
 */
@Injectable()
export class AuthService {
  /**
   * Injects dependencies for user management, JWT, and 2FA operations.
   */
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly twoFactorAuthService: TwoFactorAuthService,
  ) {}

  /**
   * Validates user credentials (email and password).
   * @param email - User's email address
   * @param password - User's password
   * @returns User object without passwordHash if valid, otherwise null
   */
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

  /**
   * Registers a new user and automatically logs them in.
   * @param registerDto - Registration data
   * @returns JWT tokens for the newly created user
   */
  async register(
    registerDto: RegisterDto,
  ): Promise<{ access_token: string; refresh_token: string }> {
    // Create the user
    const createdUser = await this.usersService.create(registerDto);

    // Fetch the full user entity with relations for login
    const userEntity = await this.usersService.findUserEntityById(
      createdUser.id,
    );

    // Automatically log the user in and return tokens
    return this.login(userEntity);
  }

  /**
   * Authenticates a user and issues JWT access/refresh tokens. Handles 2FA if enabled.
   * @param user - User entity
   * @param totpCode - Optional TOTP code for 2FA
   * @returns Object with access_token, refresh_token, and requires2FA flag
   * @throws BadRequestException if 2FA code is required or invalid
   */
  async login(
    user: User,
    totpCode?: string,
  ): Promise<{
    access_token: string;
    refresh_token: string;
    requires2FA?: boolean;
  }> {
    // Check if user is blocked
    if (user.isBlocked) {
      throw new ForbiddenException(
        'Your account has been blocked. For more information and to request unblocking, please contact the system administrator at admin@email.com',
      );
    }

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
    // Access token: 1 hour (uses JWT_EXPIRES_IN from .env via module config)
    const accessToken = this.jwtService.sign(payload);

    // Refresh token: 7 days for long-term sessions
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

  /**
   * Retrieves a user by email (with password hash).
   * @param email - User's email address
   * @returns User entity or null if not found
   */
  async getUserByEmail(email: string): Promise<User | null> {
    return this.usersService.findUserWithPasswordByEmail(email);
  }

  /**
   * Removes the refresh token for a user (logout/revoke).
   * @param userId - User's ID
   */
  async removeRefreshToken(userId: string): Promise<void> {
    await this.usersService.updateRefreshToken(userId, null);
  }

  /**
   * NEW (FULL) FUNCTION: Gets the fully hydrated user profile with all roles and permissions.
   * This is for the new /me endpoint.
   * @param userId - The ID of the authenticated user
   * @returns The full profile DTO
   */
  async getFullUserProfile(userId: string): Promise<ProfileResponseDto> {
    // 1. Fetch the user with ALL relations needed
    const user = await this.usersService.findUserWithAllRelationsById(userId);

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // 2. Manually map the entities to our new DTOs
    const roles =
      user.userRoles?.map((userRole) => {
        const permissions =
          userRole.role.rolePermissions
            ?.map((rolePerm) => {
              // Ensure permission exists before mapping
              if (rolePerm.permission) {
                return plainToInstance(
                  ProfilePermissionDto,
                  rolePerm.permission,
                  {
                    excludeExtraneousValues: true,
                  },
                );
              }
              return null; // Handle case where permission might be null
            })
            .filter((p) => p !== null) || []; // Filter out any nulls

        const roleDto = plainToInstance(ProfileRoleDto, userRole.role, {
          excludeExtraneousValues: true,
        });
        roleDto.permissions = permissions;
        return roleDto;
      }) || [];

    const profileDto = plainToInstance(ProfileResponseDto, user, {
      excludeExtraneousValues: true,
    });
    profileDto.roles = roles;
    profileDto.twoFactorEnabled = user.twoFactorEnabled;

    return profileDto;
  }

  /**
   * Sets up 2FA for a user, generating secret, QR code, and backup codes.
   * @param userId - User's ID
   * @returns Setup2FAResponseDto with secret, QR code URL, and backup codes
   * @throws BadRequestException if 2FA is already enabled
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
   * Enables 2FA for a user after verifying the TOTP code.
   * @param userId - User's ID
   * @param totpCode - TOTP code from authenticator app
   * @throws BadRequestException if already enabled or code is invalid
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
   * Disables 2FA for a user after verifying the TOTP or backup code.
   * @param userId - User's ID
   * @param totpCode - TOTP or backup code
   * @throws BadRequestException if not enabled or code is invalid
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
   * Retrieves a user with only 2FA-related fields (for security).
   * @param userId - User's ID
   * @returns UserFor2FA object
   */
  async getUserFor2FA(userId: string): Promise<UserFor2FA> {
    return this.usersService.findUserFor2FA(userId);
  }

  /**
   * Get complete user profile for authenticated user
   * @param userId - User's ID
   * @returns Complete user profile with all necessary fields
   */
  async getUserProfile(userId: string): Promise<{
    id: string;
    email: string;
    firstName: string;
    lastName: string;
    twoFactorEnabled: boolean;
    createdAt: Date;
  }> {
    // Use existing method that returns full user entity
    const user = await this.usersService.findUserEntityById(userId);

    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      twoFactorEnabled: user.twoFactorEnabled,
      createdAt: user.createdAt,
    };
  }

  /**
   * Verifies a 2FA code (TOTP or backup code) for a user.
   * @param user - UserFor2FA object
   * @param code - Code to verify
   * @returns True if valid, false otherwise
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
