import { RoleMapper } from './role.mapper';
import { CreateRoleDto } from '../dtos/create-role.dto';
import { Role } from '../entities/role.entity';
import { UpdateRoleDto } from '../dtos/update-role.dto';
import { ResponseRoleDto } from '../dtos/response-role.dto';
import { RolePermission } from '../entities/role-permission.entity';

describe('RoleMapper', () => {
  describe('toEntity', () => {
    it('should map a CreateRoleDto to a Role entity', () => {
      const createDto: CreateRoleDto = {
        name: 'Admin',
        description: 'Administrator role',
      };
      const entity = RoleMapper.toEntity(createDto);

      expect(entity).toBeInstanceOf(Role);
      expect(entity.name).toBe('Admin');
      expect(entity.description).toBe('Administrator role');
    });
  });

  describe('updateEntity', () => {
    let entity: Role;

    beforeEach(() => {
      entity = new Role();
      entity.id = '1';
      entity.name = 'Old Name';
      entity.description = 'Old Description';
    });

    it('should update all provided fields', () => {
      const updateDto: UpdateRoleDto = {
        name: 'New Name',
        description: 'New Description',
      };
      const updated = RoleMapper.updateEntity(entity, updateDto);
      expect(updated.name).toBe('New Name');
      expect(updated.description).toBe('New Description');
    });

    it('should not update undefined fields', () => {
      const updateDto: UpdateRoleDto = { name: 'New Name Only' };
      const updated = RoleMapper.updateEntity(entity, updateDto);
      expect(updated.name).toBe('New Name Only');
      expect(updated.description).toBe('Old Description');
    });
  });

  describe('toResponseDto', () => {
    it('should map a Role entity to a ResponseRoleDto', () => {
      const role = new Role();
      role.id = '1';
      role.name = 'Admin';
      role.description = 'Admin user';
      role.rolePermissions = [
        { permission: { id: 'perm-1' } },
        { permission: { id: 'perm-2' } },
      ] as RolePermission[];

      const dto = RoleMapper.toResponseDto(role);
      expect(dto).toBeInstanceOf(ResponseRoleDto);
      expect(dto.id).toBe('1');
      expect(dto.name).toBe('Admin');
      expect(dto.permissionIds).toEqual(['perm-1', 'perm-2']);
    });

    it('should handle a role with no permissions', () => {
      const role = new Role();
      role.id = '2';
      role.name = 'Guest';
      role.rolePermissions = [];

      const dto = RoleMapper.toResponseDto(role);
      expect(dto.permissionIds).toEqual([]);
    });
  });

  describe('toResponseDtoList', () => {
    it('should map an array of Role entities to an array of DTOs', () => {
      const role1 = new Role();
      const role2 = new Role();
      const dtoList = RoleMapper.toResponseDtoList([role1, role2]);
      expect(dtoList.length).toBe(2);
      expect(dtoList[0]).toBeInstanceOf(ResponseRoleDto);
    });
  });
});
