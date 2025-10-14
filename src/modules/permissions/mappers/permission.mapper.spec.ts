import { PermissionMapper } from './permission.mapper';
import { CreatePermissionDto } from '../dtos/create-permission.dto';
import { Permission } from '../entities/permission.entity';
import { UpdatePermissionDto } from '../dtos/update-permission.dto';

describe('PermissionMapper', () => {
  describe('toEntity', () => {
    it('debería mapear un DTO de creación a una entidad', () => {
      const createDto: CreatePermissionDto = {
        name: 'Test Permission',
        description: 'A description',
      };
      const entity = PermissionMapper.toEntity(createDto);
      expect(entity).toBeInstanceOf(Permission);
      expect(entity.name).toEqual(createDto.name);
      expect(entity.description).toEqual(createDto.description);
    });

    it('debería manejar un DTO sin descripción', () => {
      const createDto: CreatePermissionDto = { name: 'Test Permission' };
      const entity = PermissionMapper.toEntity(createDto);
      expect(entity.description).toBeUndefined();
    });
  });

  describe('updateEntity', () => {
    let entity: Permission;

    beforeEach(() => {
      entity = new Permission();
      entity.id = '1';
      entity.name = 'Original Name';
      entity.description = 'Original Description';
    });

    it('debería actualizar solo el nombre', () => {
      const updateDto: UpdatePermissionDto = { name: 'New Name' };
      const updatedEntity = PermissionMapper.updateEntity(entity, updateDto);
      expect(updatedEntity.name).toEqual('New Name');
      expect(updatedEntity.description).toEqual('Original Description');
    });

    it('debería actualizar solo la descripción', () => {
      const updateDto: UpdatePermissionDto = { description: 'New Description' };
      const updatedEntity = PermissionMapper.updateEntity(entity, updateDto);
      expect(updatedEntity.name).toEqual('Original Name');
      expect(updatedEntity.description).toEqual('New Description');
    });

    it('no debería actualizar nada si el DTO está vacío', () => {
      const updateDto: UpdatePermissionDto = {};
      const updatedEntity = PermissionMapper.updateEntity(entity, updateDto);
      expect(updatedEntity.name).toEqual('Original Name');
      expect(updatedEntity.description).toEqual('Original Description');
    });
  });
});
