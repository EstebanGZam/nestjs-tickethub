import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from 'src/modules/users/users.service';

/**
 * JWT payload interface for authentication.
 * @property sub - User ID (subject)
 * @property email - User email
 */
interface JwtPayload {
  sub: string;
  email: string;
}

/**
 * Authenticated user object returned by the JWT strategy.
 * @property id - User ID
 * @property email - User email
 * @property roles - Array of role names
 * @property permissions - Array of permission names
 */
interface AuthenticatedUser {
  id: string;
  email: string;
  roles: string[];
  permissions: string[];
}

/**
 * Passport JWT strategy for validating and authenticating users via JWT tokens.
 *
 * This strategy extracts the JWT from the Authorization header, validates it,
 * and loads the user, roles, and permissions for downstream guards and decorators.
 *
 * @see https://docs.nestjs.com/security/authentication#jwt-functionality
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  /**
   * Constructs the JWT strategy with dependencies and configures Passport.
   * @param configService - Service to access environment variables
   * @param usersService - Service to fetch user data
   */
  constructor(
    private readonly configService: ConfigService,
    private readonly usersService: UsersService,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: configService.get<string>('JWT_SECRET') || 'supersecret',
    });
  }

  /**
   * Validates the JWT payload and loads the authenticated user.
   *
   * @param payload - Decoded JWT payload
   * @returns AuthenticatedUser object with id, email, roles, and permissions
   * @throws UnauthorizedException if user is not found
   */
  async validate(payload: JwtPayload): Promise<AuthenticatedUser> {
    const user = await this.usersService.findUserWithPasswordByEmail(
      payload.email,
    );
    if (!user) {
      throw new UnauthorizedException('Invalid token: user not found');
    }

    // Extract roles
    const roles = user.userRoles?.map((ur) => ur.role.name) || [];

    // Extract permissions from all roles (deduplicated)
    const permissionsSet = new Set<string>();
    user.userRoles?.forEach((userRole) => {
      userRole.role.rolePermissions?.forEach((rolePermission) => {
        if (rolePermission.permission?.name) {
          permissionsSet.add(rolePermission.permission.name);
        }
      });
    });

    const permissions = Array.from(permissionsSet);

    return {
      id: user.id,
      email: user.email,
      roles,
      permissions,
    };
  }
}
