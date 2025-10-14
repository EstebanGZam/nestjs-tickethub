import { Test, TestingModule } from '@nestjs/testing';
import { EventCategoriesController } from './event-categories.controller';
import { EventCategoriesService } from './event-categories.service';
import { CreateEventCategoryDto } from './dtos/create-event-category.dto';
import { UpdateEventCategoryDto } from './dtos/update-event-category.dto';
import { ResponseEventCategoryDto } from './dtos/response-event-category.dto';

const mockEventCategoriesService = {
  create: jest.fn(),
  findAll: jest.fn(),
  findOne: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};

describe('EventCategoriesController', () => {
  let controller: EventCategoriesController;

  const mockCategoryDto: ResponseEventCategoryDto = {
    id: 'a-uuid-string',
    name: 'Concert',
    description: 'Live music events',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EventCategoriesController],
      providers: [
        {
          provide: EventCategoriesService,
          useValue: mockEventCategoriesService,
        },
      ],
    }).compile();

    controller = module.get<EventCategoriesController>(
      EventCategoriesController,
    );
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  describe('create', () => {
    it('should call service.create with correct data', async () => {
      const createDto: CreateEventCategoryDto = { name: 'New Category' };
      mockEventCategoriesService.create.mockResolvedValue(mockCategoryDto);

      const result = await controller.create(createDto);

      expect(mockEventCategoriesService.create).toHaveBeenCalledWith(createDto);
      expect(result).toEqual(mockCategoryDto);
    });
  });

  describe('findAll', () => {
    it('should call service.findAll and return an array of categories', async () => {
      mockEventCategoriesService.findAll.mockResolvedValue([mockCategoryDto]);

      const result = await controller.findAll();

      expect(mockEventCategoriesService.findAll).toHaveBeenCalled();
      expect(result).toEqual([mockCategoryDto]);
    });
  });

  describe('findOne', () => {
    it('should call service.findOne with the correct id', async () => {
      const id = 'a-uuid-string';
      mockEventCategoriesService.findOne.mockResolvedValue(mockCategoryDto);

      const result = await controller.findOne(id);

      expect(mockEventCategoriesService.findOne).toHaveBeenCalledWith(id);
      expect(result).toEqual(mockCategoryDto);
    });
  });

  describe('update', () => {
    it('should call service.update with correct id and data', async () => {
      const id = 'a-uuid-string';
      const updateDto: UpdateEventCategoryDto = { name: 'Updated Category' };
      mockEventCategoriesService.update.mockResolvedValue({
        ...mockCategoryDto,
        ...updateDto,
      });

      const result = await controller.update(id, updateDto);

      expect(mockEventCategoriesService.update).toHaveBeenCalledWith(
        id,
        updateDto,
      );
      expect(result.name).toEqual(updateDto.name);
    });
  });

  describe('remove', () => {
    it('should call service.remove with the correct id', async () => {
      const id = 'a-uuid-string';
      mockEventCategoriesService.remove.mockResolvedValue(undefined);

      await controller.remove(id);

      expect(mockEventCategoriesService.remove).toHaveBeenCalledWith(id);
    });
  });
});
