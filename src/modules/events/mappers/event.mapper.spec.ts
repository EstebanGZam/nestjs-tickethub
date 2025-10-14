import { EventMapper } from './event.mapper';
import { Event } from '../entities/event.entity';
import { ResponseEventDto } from '../dto/response-event.dto';
import { EventCategory } from '../../event-categories/entities/event-category.entity';
import { Venue } from '../../venues/entities/venue.entity';
import { EventStatus } from '../enums/event-status.enum';

describe('EventMapper', () => {
  const mockCategory = { id: 'cat-1', name: 'Concert' } as EventCategory;
  const mockVenue = { id: 'venue-1', name: 'Stadium' } as Venue;

  const fullEvent: Event = {
    id: 'event-1',
    title: 'Full Event',
    description: 'A description',
    date: new Date(),
    status: EventStatus.ACTIVE,
    category: mockCategory,
    venue: mockVenue,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as Event;

  describe('toResponseDto', () => {
    it('debería mapear una entidad completa a un DTO de respuesta', () => {
      const dto = EventMapper.toResponseDto(fullEvent);
      expect(dto).toBeInstanceOf(ResponseEventDto);
      expect(dto.id).toEqual(fullEvent.id);
      expect(dto.title).toEqual(fullEvent.title);
      expect(dto.category.id).toEqual(mockCategory.id);
      expect(dto.venue.id).toEqual(mockVenue.id);
    });

    it('debería manejar una entidad sin categoría', () => {
      const eventWithoutCategory: Partial<Event> = {
        ...fullEvent,
        category: undefined,
      };
      const dto = EventMapper.toResponseDto(eventWithoutCategory as Event);
      expect(dto.category).toBeUndefined();
    });

    it('debería manejar una entidad sin venue', () => {
      const eventWithoutVenue: Partial<Event> = {
        ...fullEvent,
        venue: undefined,
      };
      const dto = EventMapper.toResponseDto(eventWithoutVenue as Event);
      expect(dto.venue).toBeUndefined();
    });
  });

  describe('toResponseDtoList', () => {
    it('debería mapear un array de entidades a un array de DTOs', () => {
      const dtoList = EventMapper.toResponseDtoList([fullEvent, fullEvent]);
      expect(dtoList).toHaveLength(2);
      expect(dtoList[0]).toBeInstanceOf(ResponseEventDto);
    });

    it('debería retornar un array vacío si la entrada es un array vacío', () => {
      const dtoList = EventMapper.toResponseDtoList([]);
      expect(dtoList).toHaveLength(0);
    });
  });
});
