import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { UnauthorizedException } from '@nestjs/common';
import { JwtStrategy } from './jwt.strategy';
import { UsersService } from '../../users/users.service';
import { User } from '../../users/entities/user.entity';

const mockUsersService = {
  findUserWithPasswordByEmail: jest.fn(),
};

describe('JwtStrategy', () => {
  let strategy: JwtStrategy;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        JwtStrategy,
        { provide: UsersService, useValue: mockUsersService },
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn((key: string) => {
              if (key === 'JWT_SECRET') return 'supersecret';
              return null;
            }),
          },
        },
      ],
    }).compile();

    strategy = module.get<JwtStrategy>(JwtStrategy);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(strategy).toBeDefined();
  });

  it('debería validar y retornar un usuario con roles y permisos únicos', async () => {
    const mockUser: Partial<User> = {
      id: 'user-uuid',
      email: 'test@example.com',
      userRoles: [
        {
          role: {
            name: 'ADMINISTRATOR',
            rolePermissions: [
              { permission: { name: 'CREATE_USER' } },
              { permission: { name: 'VIEW_USERS' } },
            ],
          },
        },
        {
          role: {
            name: 'BUYER',
            rolePermissions: [
              { permission: { name: 'VIEW_EVENTS' } },
              // Permiso duplicado para probar la deduplicación (Set)
              { permission: { name: 'VIEW_USERS' } },
            ],
          },
        },
      ] as any,
    };

    mockUsersService.findUserWithPasswordByEmail.mockResolvedValue(mockUser);

    const payload = { email: 'test@example.com', sub: 'user-uuid' };
    const result = await strategy.validate(payload);

    expect(result).toEqual({
      id: 'user-uuid',
      email: 'test@example.com',
      roles: ['ADMINISTRATOR', 'BUYER'],
      permissions: expect.arrayContaining([
        'CREATE_USER',
        'VIEW_USERS',
        'VIEW_EVENTS',
      ]),
    });
    // Validar que no hay duplicados
    expect(result.permissions).toHaveLength(3);
  });

  it('debería manejar un usuario sin roles asignados', async () => {
    const mockUserWithoutRoles: Partial<User> = {
      id: 'user-uuid-2',
      email: 'noroles@example.com',
      userRoles: [], // Sin roles
    };

    mockUsersService.findUserWithPasswordByEmail.mockResolvedValue(
      mockUserWithoutRoles,
    );

    const payload = { email: 'noroles@example.com', sub: 'user-uuid-2' };
    const result = await strategy.validate(payload);

    expect(result).toEqual({
      id: 'user-uuid-2',
      email: 'noroles@example.com',
      roles: [],
      permissions: [],
    });
  });

  it('debería manejar un rol sin permisos asignados', async () => {
    const mockUserWithEmptyRole: Partial<User> = {
      id: 'user-uuid-3',
      email: 'emptyrole@example.com',
      userRoles: [{ role: { name: 'EMPTY_ROLE', rolePermissions: [] } }] as any,
    };

    mockUsersService.findUserWithPasswordByEmail.mockResolvedValue(
      mockUserWithEmptyRole,
    );

    const payload = { email: 'emptyrole@example.com', sub: 'user-uuid-3' };
    const result = await strategy.validate(payload);

    expect(result).toEqual({
      id: 'user-uuid-3',
      email: 'emptyrole@example.com',
      roles: ['EMPTY_ROLE'],
      permissions: [],
    });
  });

  it('debería lanzar UnauthorizedException si el usuario no existe', async () => {
    mockUsersService.findUserWithPasswordByEmail.mockResolvedValue(null);
    const payload = { email: 'notfound@example.com', sub: 'user-uuid' };

    await expect(strategy.validate(payload)).rejects.toThrow(
      new UnauthorizedException('Invalid token: user not found'),
    );
  });
});
