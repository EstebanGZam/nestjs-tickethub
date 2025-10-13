import { ExtractJwt, Strategy } from 'passport-jwt';
import { PassportStrategy } from '@nestjs/passport';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersService } from 'src/modules/users/users.service';

interface JwtPayload {
  sub: string;
  email: string;
}

interface AuthenticatedUser {
  id: string;
  email: string;
  roles: string[];
  permissions: string[];
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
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
