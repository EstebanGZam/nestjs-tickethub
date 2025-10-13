import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/role.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<string[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }
    const request = context
      .switchToHttp()
      .getRequest<{ user?: { roles?: string[] } }>();
    const user = request.user;
    const userRoleNames: string[] = Array.isArray(user?.roles)
      ? user.roles
      : [];
    if (!user || userRoleNames.length === 0) {
      throw new ForbiddenException('No roles found for user');
    }
    const hasRole = userRoleNames.some((roleName) =>
      requiredRoles.includes(roleName),
    );
    if (!hasRole) {
      throw new ForbiddenException('You do not have the required role');
    }
    return true;
  }
}
