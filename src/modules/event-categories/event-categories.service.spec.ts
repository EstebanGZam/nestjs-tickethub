import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventCategoriesService } from './event-categories.service';
import { EventCategory } from './entities/event-category.entity';
import { ConflictException, NotFoundException } from '@nestjs/common';
import { CreateEventCategoryDto } from './dtos/create-event-category.dto';
import { UpdateEventCategoryDto } from './dtos/update-event-category.dto';

type MockRepository = {
  findOne: jest.Mock;
  find: jest.Mock;
  create: jest.Mock;
  save: jest.Mock;
  remove: jest.Mock;
};

const createMockRepository = (): MockRepository => ({
  findOne: jest.fn(),
  find: jest.fn(),
  create: jest.fn(),
  save: jest.fn(),
  remove: jest.fn(),
});

describe('EventCategoriesService', () => {
  let service: EventCategoriesService;
  let categoryRepository: MockRepository;

  const mockCategory: EventCategory = {
    id: 'a-uuid-string',
    name: 'Concert',
    description: 'Live music events',
    events: [],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventCategoriesService,
        {
          provide: getRepositoryToken(EventCategory),
          useFactory: createMockRepository,
        },
      ],
    }).compile();

    service = module.get<EventCategoriesService>(EventCategoriesService);
    categoryRepository = module.get(getRepositoryToken(EventCategory));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('debería estar definido', () => {
    expect(service).toBeDefined();
  });

  describe('create', () => {
    it('debería crear y retornar una categoría de evento', async () => {
      const createDto: CreateEventCategoryDto = { name: 'New Category' };

      categoryRepository.findOne.mockResolvedValue(null);
      categoryRepository.create.mockReturnValue({
        ...createDto,
      } as unknown as EventCategory);
      categoryRepository.save.mockResolvedValue({
        ...mockCategory,
        ...createDto,
      } as EventCategory);

      const result = await service.create(createDto);
      expect(result.name).toEqual(createDto.name);
      expect(categoryRepository.save).toHaveBeenCalledWith({
        ...createDto,
      } as unknown as EventCategory);
    });

    it('debería lanzar ConflictException si el nombre de la categoría ya existe', async () => {
      const createDto: CreateEventCategoryDto = { name: 'Concert' };
      categoryRepository.findOne.mockResolvedValue(mockCategory);
      await expect(service.create(createDto)).rejects.toThrow(
        ConflictException,
      );
    });
  });

  describe('findAll', () => {
    it('debería retornar un array de categorías', async () => {
      categoryRepository.find.mockResolvedValue([mockCategory]);
      const result = await service.findAll();
      expect(result).toBeInstanceOf(Array);
      expect(result[0].name).toEqual(mockCategory.name);
    });
  });

  describe('findOne', () => {
    it('debería encontrar y retornar una categoría por ID', async () => {
      categoryRepository.findOne.mockResolvedValue(mockCategory);
      const result = await service.findOne(mockCategory.id);
      expect(result.id).toEqual(mockCategory.id);
    });

    it('debería lanzar NotFoundException si la categoría no existe', async () => {
      categoryRepository.findOne.mockResolvedValue(null);
      await expect(service.findOne('wrong-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('update', () => {
    it('debería actualizar el nombre y la descripción de una categoría', async () => {
      const updateDto: UpdateEventCategoryDto = {
        name: 'Updated Concert',
        description: 'New description',
      };
      const updatedCategory = {
        ...mockCategory,
        ...updateDto,
      } as EventCategory;

      categoryRepository.findOne
        .mockResolvedValueOnce(mockCategory) // existencia de la original
        .mockResolvedValueOnce(null); // nombre no está tomado por otro

      categoryRepository.save.mockResolvedValue(updatedCategory);

      const result = await service.update(mockCategory.id, updateDto);
      expect(result.name).toEqual('Updated Concert');
      expect(result.description).toEqual('New description');
    });

    it('debería actualizar solo la descripción si el nombre no se proporciona', async () => {
      const updateDto: UpdateEventCategoryDto = {
        description: 'Only description updated',
      };
      const updatedCategory = {
        ...mockCategory,
        ...updateDto,
      } as EventCategory;

      categoryRepository.findOne.mockResolvedValue(mockCategory);
      categoryRepository.save.mockResolvedValue(updatedCategory);

      const result = await service.update(mockCategory.id, updateDto);
      expect(categoryRepository.findOne).toHaveBeenCalledTimes(1);
      expect(result.description).toEqual('Only description updated');
      expect(result.name).toEqual(mockCategory.name);
    });

    it('debería lanzar ConflictException si el nuevo nombre ya está en uso por otra categoría', async () => {
      const updateDto: UpdateEventCategoryDto = { name: 'Existing Name' };

      categoryRepository.findOne
        .mockResolvedValueOnce(mockCategory) // la que se quiere actualizar
        .mockResolvedValueOnce({
          id: 'another-id',
          name: 'Existing Name',
        } as Partial<EventCategory>);

      await expect(service.update(mockCategory.id, updateDto)).rejects.toThrow(
        ConflictException,
      );
    });

    it('debería lanzar NotFoundException si la categoría a actualizar no existe', async () => {
      categoryRepository.findOne.mockResolvedValue(null);
      await expect(service.update('wrong-id', {})).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('remove', () => {
    it('debería eliminar una categoría si no tiene eventos asociados', async () => {
      const categoryWithoutEvents = {
        ...mockCategory,
        events: [],
      } as EventCategory;
      categoryRepository.findOne.mockResolvedValue(categoryWithoutEvents);

      await service.remove(mockCategory.id);
      expect(categoryRepository.remove).toHaveBeenCalledWith(
        categoryWithoutEvents,
      );
    });

    it('debería lanzar ConflictException si la categoría tiene eventos asociados', async () => {
      // Evita any: castea a través de unknown hacia el tipo exacto del campo
      const categoryWithEvents = {
        ...mockCategory,
        events: [{ id: 'event-1' }] as unknown as EventCategory['events'],
      } as EventCategory;

      categoryRepository.findOne.mockResolvedValue(categoryWithEvents);

      await expect(service.remove(mockCategory.id)).rejects.toThrow(
        ConflictException,
      );
    });

    it('debería lanzar NotFoundException si la categoría a eliminar no se encuentra', async () => {
      categoryRepository.findOne.mockResolvedValue(null);
      await expect(service.remove('wrong-id')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
