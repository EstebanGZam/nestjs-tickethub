import { Test, TestingModule } from '@nestjs/testing';
import { PermissionsModule } from './permissions.module';
import { PermissionsController } from './permissions.controller';
import { PermissionsService } from './permissions.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Permission } from './entities/permission.entity';
import { RolePermission } from '../roles/entities/role-permission.entity';

describe('PermissionsModule', () => {
  let module: TestingModule;

  beforeEach(async () => {
    module = await Test.createTestingModule({
      imports: [PermissionsModule],
    })
      .overrideProvider(getRepositoryToken(Permission))
      .useValue({})
      .overrideProvider(getRepositoryToken(RolePermission))
      .useValue({})
      .compile();
  });

  it('should be defined', () => {
    expect(module).toBeDefined();
  });

  it('should provide PermissionsController', () => {
    const controller = module.get<PermissionsController>(PermissionsController);
    expect(controller).toBeDefined();
  });

  it('should provide PermissionsService', () => {
    const service = module.get<PermissionsService>(PermissionsService);
    expect(service).toBeDefined();
  });
});
