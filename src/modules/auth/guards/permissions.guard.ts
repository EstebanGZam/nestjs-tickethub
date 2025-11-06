import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import { PermissionEnum } from '../enums/permissions.enum';

/**
 * Guard that validates if the user has the required permissions
 * This guard checks the permissions array in the user object (populated by JWT strategy)
 */
@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    // Check if route is public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // If route is public, skip permission check
    if (isPublic) {
      return true;
    }

    // Get required permissions from decorator metadata
    const requiredPermissions = this.reflector.getAllAndOverride<
      PermissionEnum[]
    >(PERMISSIONS_KEY, [context.getHandler(), context.getClass()]);

    // If no permissions are required, allow access
    if (!requiredPermissions || requiredPermissions.length === 0) {
      return true;
    }

    // Get user from request (populated by JwtAuthGuard)
    const request = context.switchToHttp().getRequest<{
      user?: {
        id: string;
        email: string;
        permissions?: string[];
      };
    }>();

    const user = request.user;

    // Validate user exists
    if (!user) {
      throw new ForbiddenException('User not authenticated');
    }

    // Get user permissions
    const userPermissions: string[] = Array.isArray(user.permissions)
      ? user.permissions
      : [];

    // Check if user has no permissions
    if (userPermissions.length === 0) {
      throw new ForbiddenException(
        'You do not have any permissions assigned. Contact an administrator.',
      );
    }

    // Check if user has at least one of the required permissions
    const hasPermission = requiredPermissions.some((permission) =>
      userPermissions.includes(permission),
    );

    if (!hasPermission) {
      throw new ForbiddenException(
        `You do not have the required permission. Required: ${requiredPermissions.join(' OR ')}`,
      );
    }

    return true;
  }
}
