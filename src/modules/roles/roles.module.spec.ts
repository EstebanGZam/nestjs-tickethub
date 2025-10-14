import { Test, TestingModule } from '@nestjs/testing';
import { RolesModule } from './roles.module';
import { RolesController } from './roles.controller';
import { RolesService } from './roles.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Role } from './entities/role.entity';
import { RolePermission } from './entities/role-permission.entity';
import { Permission } from '../permissions/entities/permission.entity';
import { UserRole } from '../users/entities/user-role.entity';

describe('RolesModule', () => {
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [RolesModule],
    })
      .overrideProvider(getRepositoryToken(Role))
      .useValue({})
      .overrideProvider(getRepositoryToken(RolePermission))
      .useValue({})
      .overrideProvider(getRepositoryToken(Permission))
      .useValue({})
      .overrideProvider(getRepositoryToken(UserRole))
      .useValue({})
      .compile();
  });

  it('should be defined', () => {
    expect(module).toBeDefined();
  });

  it('should provide RolesController', () => {
    const controller = module.get<RolesController>(RolesController);
    expect(controller).toBeDefined();
  });

  it('should provide RolesService', () => {
    const service = module.get<RolesService>(RolesService);
    expect(service).toBeDefined();
  });
});
