import { Test, TestingModule } from '@nestjs/testing';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';

const mockUsersService = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  findByEmail: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('UsersController', () => {
  let controller: UsersController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [UsersController],
      providers: [
        {
          provide: UsersService,
          useValue: mockUsersService,
        },
      ],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(PermissionsGuard)
      .useValue({ canActivate: () => true })
      .compile();

    controller = module.get<UsersController>(UsersController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('should create a user', async () => {
    const user = { email: 'test@test.com' };
    mockUsersService.create.mockResolvedValue(user);
    const result = await controller.create(user as any);
    expect(result).toEqual(user);
  });

  it('should find all users', async () => {
    const users = [{ email: 'test@test.com' }];
    mockUsersService.findAll.mockResolvedValue(users);
    const result = await controller.findAll();
    expect(result).toEqual(users);
  });

  it('should find one user by id', async () => {
    const user = { id: '1' };
    mockUsersService.findOne.mockResolvedValue(user);
    const result = await controller.findOne('1');
    expect(result).toEqual(user);
  });

  it('should find one user by email', async () => {
    const user = { email: 'test@test.com' };
    mockUsersService.findByEmail.mockResolvedValue(user);
    const result = await controller.findByEmail('test@test.com');
    expect(result).toEqual(user);
  });

  it('should update a user', async () => {
    const user = { email: 'new@test.com' };
    mockUsersService.update.mockResolvedValue(user);
    const result = await controller.update('1', { email: 'new@test.com' });
    expect(result).toEqual(user);
  });

  it('should remove a user', async () => {
    mockUsersService.remove.mockResolvedValue(undefined);
    await controller.remove('1');
    expect(mockUsersService.remove).toHaveBeenCalled();
  });
});
