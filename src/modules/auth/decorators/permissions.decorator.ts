import { SetMetadata } from '@nestjs/common';
import { PermissionEnum } from '../enums/permissions.enum';

export const PERMISSIONS_KEY = 'permissions';

/**
 * Decorator to require specific permissions for an endpoint
 * @param permissions - One or more permissions required to access the endpoint
 * @example
 * @RequirePermission(PermissionEnum.CREATE_EVENT)
 * @RequirePermission(PermissionEnum.UPDATE_EVENT, PermissionEnum.DELETE_EVENT)
 */
export const RequirePermission = (...permissions: PermissionEnum[]) =>
  SetMetadata(PERMISSIONS_KEY, permissions);
