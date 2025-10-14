import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { DataSource, ObjectLiteral, Repository } from 'typeorm';
import { SeedService } from './seed.service';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../users/entities/user-role.entity';
import { Role } from '../roles/entities/role.entity';
import { RolePermission } from '../roles/entities/role-permission.entity';
import { Permission } from '../permissions/entities/permission.entity';
import { Event } from '../events/entities/event.entity';
import { EventCategory } from '../event-categories/entities/event-category.entity';
import { Venue } from '../venues/entities/venue.entity';
import { TicketType } from '../events/entities/ticket-type.entity';
import { PermissionEnum } from '../auth/enums/permissions.enum';

type MockRepository<T extends ObjectLiteral = any> = Record<
  keyof Pick<Repository<T>, 'create' | 'save' | 'query'>,
  jest.Mock
>;

const createMockRepository = <
  T extends ObjectLiteral = any,
>(): MockRepository<T> => ({
  create: jest.fn((dto?: object) => dto || {}),
  save: jest.fn((entity) => Promise.resolve(entity)),
  query: jest.fn().mockResolvedValue(undefined),
});

// QueryRunner y DataSource mocks con todas las funciones que el servicio usa
const mockQueryRunner = {
  connect: jest.fn(),
  startTransaction: jest.fn(),
  commitTransaction: jest.fn(),
  rollbackTransaction: jest.fn(),
  release: jest.fn(),
  query: jest.fn(), // se valida el TRUNCATE aquí
};

const mockDataSource = {
  createQueryRunner: jest.fn(() => mockQueryRunner),
};

describe('SeedService', () => {
  let service: SeedService;
  let permissionRepository: MockRepository<Permission>;
  let roleRepository: MockRepository<Role>;
  let userRepository: MockRepository<User>;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        SeedService,
        { provide: DataSource, useValue: mockDataSource },
        { provide: getRepositoryToken(User), useFactory: createMockRepository },
        {
          provide: getRepositoryToken(UserRole),
          useFactory: createMockRepository,
        },
        { provide: getRepositoryToken(Role), useFactory: createMockRepository },
        {
          provide: getRepositoryToken(RolePermission),
          useFactory: createMockRepository,
        },
        {
          provide: getRepositoryToken(Permission),
          useFactory: createMockRepository,
        },
        {
          provide: getRepositoryToken(EventCategory),
          useFactory: createMockRepository,
        },
        {
          provide: getRepositoryToken(Venue),
          useFactory: createMockRepository,
        },
        {
          provide: getRepositoryToken(Event),
          useFactory: createMockRepository,
        },
        {
          provide: getRepositoryToken(TicketType),
          useFactory: createMockRepository,
        },
      ],
    }).compile();

    service = module.get<SeedService>(SeedService);
    permissionRepository = module.get(getRepositoryToken(Permission));
    roleRepository = module.get(getRepositoryToken(Role));
    userRepository = module.get(getRepositoryToken(User));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('seed', () => {
    it('should execute all seeding steps successfully', async () => {
      // Asegura que la transacción "feliz" pase
      roleRepository.save
        .mockResolvedValueOnce({ id: 'admin-role-id', name: 'ADMINISTRATOR' })
        .mockResolvedValueOnce({ id: 'organizer-role-id', name: 'ORGANIZER' })
        .mockResolvedValueOnce({ id: 'buyer-role-id', name: 'BUYER' });

      userRepository.save
        .mockResolvedValueOnce({
          id: 'admin-user-id',
          email: 'admin@tickethub.com',
        })
        .mockResolvedValueOnce({
          id: 'organizer1-user-id',
          email: 'organizer@tickethub.com',
        })
        .mockResolvedValueOnce({
          id: 'organizer2-user-id',
          email: 'maria.events@tickethub.com',
        })
        .mockResolvedValueOnce({
          id: 'buyer1-user-id',
          email: 'buyer@tickethub.com',
        })
        .mockResolvedValueOnce({
          id: 'buyer2-user-id',
          email: 'ana.garcia@tickethub.com',
        });

      // Por si el servicio hace TRUNCATEs
      mockQueryRunner.query.mockResolvedValue(undefined);

      const result = await service.seed();

      expect(mockQueryRunner.connect).toHaveBeenCalled();
      expect(mockQueryRunner.startTransaction).toHaveBeenCalled();

      // Validar que efectivamente se llamó a algún TRUNCATE en tickets (ajusta si tu servicio usa otras tablas)
      expect(mockQueryRunner.query).toHaveBeenCalledWith(
        'TRUNCATE TABLE "tickets" CASCADE',
      );

      const permissionCount = Object.values(PermissionEnum).length;
      expect(permissionRepository.save).toHaveBeenCalledTimes(permissionCount);
      expect(roleRepository.save).toHaveBeenCalledTimes(3);
      expect(userRepository.save).toHaveBeenCalledTimes(5);

      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();

      expect(result.summary).toHaveProperty('permissions', permissionCount);
      expect(result.summary).toHaveProperty('roles', 3);
      expect(result.summary).toHaveProperty('users', 5);
      expect(result.message).toBe('Database seeded successfully');
    });
  });
});
