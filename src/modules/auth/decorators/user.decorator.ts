import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { User as UserEntity } from '../../users/entities/user.entity';

/**
 * Custom decorator to extract the authenticated user entity from the request.
 *
 * Use this decorator in controller methods to access the current user.
 *
 * @example
 *   @Get('profile')
 *   getProfile(@User() user: User) {
 *     return user;
 *   }
 *
 * @returns {UserEntity | undefined} The authenticated user entity, or undefined if not present.
 */
export const User = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): UserEntity | undefined => {
    const request = ctx.switchToHttp().getRequest<{ user?: UserEntity }>();
    return request.user;
  },
);
