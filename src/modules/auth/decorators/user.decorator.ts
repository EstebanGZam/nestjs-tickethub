import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { User as UserEntity } from '../../users/entities/user.entity';

export const User = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): UserEntity | undefined => {
    const request = ctx.switchToHttp().getRequest<{ user?: UserEntity }>();
    return request.user;
  },
);
