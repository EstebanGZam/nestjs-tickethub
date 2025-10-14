import { EventCategoryMapper } from './event-category.mapper';
import { CreateEventCategoryDto } from '../dtos/create-event-category.dto';
import { EventCategory } from '../entities/event-category.entity';
import { UpdateEventCategoryDto } from '../dtos/update-event-category.dto';

describe('EventCategoryMapper', () => {
  describe('toEntity', () => {
    it('debería mapear un DTO de creación a una entidad', () => {
      const createDto: CreateEventCategoryDto = {
        name: 'Test Category',
        description: 'A description',
      };
      const entity = EventCategoryMapper.toEntity(createDto);
      expect(entity).toBeInstanceOf(EventCategory);
      expect(entity.name).toEqual(createDto.name);
      expect(entity.description).toEqual(createDto.description);
    });
  });

  describe('updateEntity', () => {
    let entity: EventCategory;

    beforeEach(() => {
      entity = new EventCategory();
      entity.id = '1';
      entity.name = 'Original Name';
      entity.description = 'Original Description';
    });

    it('debería actualizar todos los campos proporcionados', () => {
      const updateDto: UpdateEventCategoryDto = {
        name: 'New Name',
        description: 'New Description',
      };
      const updatedEntity = EventCategoryMapper.updateEntity(entity, updateDto);
      expect(updatedEntity.name).toEqual('New Name');
      expect(updatedEntity.description).toEqual('New Description');
    });

    it('debería actualizar solo el nombre', () => {
      const updateDto: UpdateEventCategoryDto = { name: 'New Name' };
      const updatedEntity = EventCategoryMapper.updateEntity(entity, updateDto);
      expect(updatedEntity.name).toEqual('New Name');
      expect(updatedEntity.description).toEqual('Original Description');
    });

    it('debería actualizar solo la descripción', () => {
      const updateDto: UpdateEventCategoryDto = {
        description: 'New Description',
      };
      const updatedEntity = EventCategoryMapper.updateEntity(entity, updateDto);
      expect(updatedEntity.name).toEqual('Original Name');
      expect(updatedEntity.description).toEqual('New Description');
    });

    it('no debería actualizar nada si el DTO está vacío', () => {
      const updateDto: UpdateEventCategoryDto = {};
      const updatedEntity = EventCategoryMapper.updateEntity(entity, updateDto);
      expect(updatedEntity.name).toEqual('Original Name');
      expect(updatedEntity.description).toEqual('Original Description');
    });
  });
});
