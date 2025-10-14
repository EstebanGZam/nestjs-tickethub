import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventCategory } from './entities/event-category.entity';
import { CreateEventCategoryDto } from './dtos/create-event-category.dto';
import { UpdateEventCategoryDto } from './dtos/update-event-category.dto';
import { ResponseEventCategoryDto } from './dtos/response-event-category.dto';
import { EventCategoryMapper } from './mappers/event-category.mapper';

@Injectable()
export class EventCategoriesService {
  constructor(
    @InjectRepository(EventCategory)
    private readonly categoryRepo: Repository<EventCategory>,
  ) {}

  async create(
    createDto: CreateEventCategoryDto,
  ): Promise<ResponseEventCategoryDto> {
    await this.validateCategoryNameNotExists(createDto.name);

    const category = EventCategoryMapper.toEntity(createDto);
    const savedCategory = await this.categoryRepo.save(category);

    return EventCategoryMapper.toResponseDto(savedCategory);
  }

  async findAll(): Promise<ResponseEventCategoryDto[]> {
    const categories = await this.categoryRepo.find({
      order: { createdAt: 'DESC' },
    });
    return EventCategoryMapper.toResponseDtoList(categories);
  }

  async findOne(id: string): Promise<ResponseEventCategoryDto> {
    const category = await this.findEntityById(id);
    return EventCategoryMapper.toResponseDto(category);
  }

  async update(
    id: string,
    updateDto: UpdateEventCategoryDto,
  ): Promise<ResponseEventCategoryDto> {
    const category = await this.findEntityById(id);

    if (updateDto.name && updateDto.name !== category.name) {
      await this.validateCategoryNameNotExists(updateDto.name);
    }

    EventCategoryMapper.updateEntity(category, updateDto);
    const updatedCategory = await this.categoryRepo.save(category);

    return EventCategoryMapper.toResponseDto(updatedCategory);
  }

  async remove(id: string): Promise<void> {
    const category = await this.categoryRepo.findOne({
      where: { id },
      relations: ['events'],
    });

    if (!category) {
      throw new NotFoundException(`Event category with ID ${id} not found`);
    }

    // Check if category has associated events
    if (category.events && category.events.length > 0) {
      throw new ConflictException(
        `Cannot delete category with associated events. This category has ${category.events.length} event(s).`,
      );
    }

    await this.categoryRepo.remove(category);
  }

  private async findEntityById(id: string): Promise<EventCategory> {
    const category = await this.categoryRepo.findOne({
      where: { id },
    });

    if (!category) {
      throw new NotFoundException(`Event category with ID ${id} not found`);
    }

    return category;
  }

  private async validateCategoryNameNotExists(name: string): Promise<void> {
    const existingCategory = await this.categoryRepo.findOne({
      where: { name },
      select: ['id'],
    });

    if (existingCategory) {
      throw new ConflictException('Event category name already in use');
    }
  }
}
