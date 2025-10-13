import { plainToInstance } from 'class-transformer';
import { EventCategory } from '../entities/event-category.entity';
import { CreateEventCategoryDto } from '../dtos/create-event-category.dto';
import { UpdateEventCategoryDto } from '../dtos/update-event-category.dto';
import { ResponseEventCategoryDto } from '../dtos/response-event-category.dto';

export class EventCategoryMapper {
  static toEntity(createDto: CreateEventCategoryDto): EventCategory {
    const category = new EventCategory();
    category.name = createDto.name;
    category.description = createDto.description;
    return category;
  }

  static toResponseDto(category: EventCategory): ResponseEventCategoryDto {
    return plainToInstance(
      ResponseEventCategoryDto,
      {
        id: category.id,
        name: category.name,
        description: category.description,
        createdAt: category.createdAt,
        updatedAt: category.updatedAt,
      },
      { excludeExtraneousValues: true },
    );
  }

  static toResponseDtoList(
    categories: EventCategory[],
  ): ResponseEventCategoryDto[] {
    return categories.map((category) => this.toResponseDto(category));
  }

  static updateEntity(
    category: EventCategory,
    updateDto: UpdateEventCategoryDto,
  ): EventCategory {
    if (updateDto.name !== undefined) {
      category.name = updateDto.name;
    }

    if (updateDto.description !== undefined) {
      category.description = updateDto.description;
    }

    return category;
  }
}
