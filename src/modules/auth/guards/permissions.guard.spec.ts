import { Test, TestingModule } from '@nestjs/testing';
import { Reflector } from '@nestjs/core';
import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { PermissionsGuard } from './permissions.guard';
// import { PERMISSIONS_KEY } from '../decorators/permissions.decorator';
import { PermissionEnum } from '../enums/permissions.enum';

describe('PermissionsGuard', () => {
  let guard: PermissionsGuard;
  let reflector: Reflector;

  // Se define un mock base, pero se configurará en cada test
  const createMockExecutionContext = (requestData: any): ExecutionContext =>
    ({
      getHandler: jest.fn(),
      getClass: jest.fn(),
      switchToHttp: () => ({
        getRequest: jest.fn().mockReturnValue(requestData),
      }),
    }) as unknown as ExecutionContext;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        PermissionsGuard,
        {
          provide: Reflector,
          useValue: {
            getAllAndOverride: jest.fn(),
          },
        },
      ],
    }).compile();

    guard = module.get<PermissionsGuard>(PermissionsGuard);
    reflector = module.get<Reflector>(Reflector);
  });

  it('debería estar definido', () => {
    expect(guard).toBeDefined();
  });

  it('debería permitir el acceso si no se requieren permisos', () => {
    const context = createMockExecutionContext({});
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(context)).toBe(true);
  });

  it('debería permitir el acceso si el array de permisos requeridos está vacío', () => {
    const context = createMockExecutionContext({});
    jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue([]);
    expect(guard.canActivate(context)).toBe(true);
  });

  it('debería permitir el acceso si el usuario tiene el permiso requerido', () => {
    const requiredPermissions = [PermissionEnum.CREATE_EVENT];
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValue(requiredPermissions);
    const context = createMockExecutionContext({
      user: {
        permissions: [PermissionEnum.CREATE_EVENT, PermissionEnum.VIEW_EVENTS],
      },
    });

    expect(guard.canActivate(context)).toBe(true);
  });

  it('debería lanzar ForbiddenException si el usuario no tiene los permisos requeridos', () => {
    const requiredPermissions = [PermissionEnum.DELETE_USER];
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValueOnce(false) // IS_PUBLIC_KEY
      .mockReturnValueOnce(requiredPermissions); // PERMISSIONS_KEY
    const context = createMockExecutionContext({
      user: { permissions: [PermissionEnum.VIEW_EVENTS] },
    });

    expect(() => guard.canActivate(context)).toThrow(
      new ForbiddenException(
        `You do not have the required permission. Required: ${requiredPermissions.join(' OR ')}`,
      ),
    );
  });

  it('debería lanzar ForbiddenException si el usuario no tiene ningún permiso asignado', () => {
    const requiredPermissions = [PermissionEnum.CREATE_EVENT];
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValueOnce(false) // IS_PUBLIC_KEY
      .mockReturnValueOnce(requiredPermissions); // PERMISSIONS_KEY
    const context = createMockExecutionContext({ user: { permissions: [] } });

    expect(() => guard.canActivate(context)).toThrow(
      new ForbiddenException(
        'You do not have any permissions assigned. Contact an administrator.',
      ),
    );
  });

  it('debería lanzar ForbiddenException si la propiedad de permisos del usuario no es un array', () => {
    const requiredPermissions = [PermissionEnum.CREATE_EVENT];
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValueOnce(false) // IS_PUBLIC_KEY
      .mockReturnValueOnce(requiredPermissions); // PERMISSIONS_KEY
    const context = createMockExecutionContext({
      user: { permissions: 'not-an-array' },
    });

    expect(() => guard.canActivate(context)).toThrow(
      new ForbiddenException(
        'You do not have any permissions assigned. Contact an administrator.',
      ),
    );
  });

  it('debería lanzar ForbiddenException si no hay un usuario en la solicitud', () => {
    const requiredPermissions = [PermissionEnum.CREATE_EVENT];
    jest
      .spyOn(reflector, 'getAllAndOverride')
      .mockReturnValueOnce(false) // IS_PUBLIC_KEY
      .mockReturnValueOnce(requiredPermissions); // PERMISSIONS_KEY
    const context = createMockExecutionContext({}); // Sin 'user'

    expect(() => guard.canActivate(context)).toThrow(
      new ForbiddenException('User not authenticated'),
    );
  });
});
