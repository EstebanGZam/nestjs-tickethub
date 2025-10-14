import { TicketTypeMapper } from './ticket-type.mapper';
import { TicketType } from '../entities/ticket-type.entity';
import { ResponseTicketTypeDto } from '../dto/response-ticket-type.dto';

describe('TicketTypeMapper', () => {
  const mockTicketType: TicketType = {
    id: 'tt-1',
    name: 'VIP',
    description: 'VIP ticket',
    price: 150,
    quantity: 100,
    createdAt: new Date(),
    updatedAt: new Date(),
  } as TicketType;

  describe('toResponseDto', () => {
    it('debería mapear una entidad a un DTO de respuesta', () => {
      const dto = TicketTypeMapper.toResponseDto(mockTicketType);

      expect(dto).toBeInstanceOf(ResponseTicketTypeDto);
      expect(dto.id).toEqual(mockTicketType.id);
      expect(dto.name).toEqual(mockTicketType.name);
      expect(dto.price).toEqual(mockTicketType.price);
    });
  });

  describe('toResponseDtoList', () => {
    it('debería mapear un array de entidades a un array de DTOs', () => {
      const dtoList = TicketTypeMapper.toResponseDtoList([
        mockTicketType,
        mockTicketType,
      ]);
      expect(dtoList).toHaveLength(2);
      expect(dtoList[0]).toBeInstanceOf(ResponseTicketTypeDto);
    });

    it('debería retornar un array vacío si la entrada es un array vacío', () => {
      const dtoList = TicketTypeMapper.toResponseDtoList([]);
      expect(dtoList).toHaveLength(0);
    });
  });
});
