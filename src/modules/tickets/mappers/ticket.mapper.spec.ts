import { TicketMapper } from './ticket.mapper';
import { Ticket } from '../entities/ticket.entity';
import { ResponseTicketDto } from '../dto/response-ticket.dto';
import { Purchase } from 'src/modules/purchases/entities/purchase.entity';
import { TicketType } from 'src/modules/events/entities/ticket-type.entity';
import { TicketStatus } from '../enums/ticket-status.enum';

describe('TicketMapper', () => {
  // Datos de prueba para la entidad Ticket
  const mockTicketEntity: Ticket = {
    id: 'a1b2c3d4-e5f6-7890-1234-567890abcdef',
    ticketCode: 'AWESOMEFEST',
    qrCodeHash: 'a-very-secret-qr-hash-value',
    price: 99.99,
    status: TicketStatus.NOT_REDEEMED,
    seat: 'General Admission',
    purchase: new Purchase(), // Mock de la relación
    ticketType: new TicketType(), // Mock de la relación
  };

  describe('toResponseDto', () => {
    it('should correctly map a Ticket entity to a ResponseTicketDto', () => {
      const resultDto = TicketMapper.toResponseDto(mockTicketEntity);

      // Comprobaciones de tipo y propiedades
      expect(resultDto).toBeInstanceOf(ResponseTicketDto);
      expect(resultDto).toHaveProperty('id', mockTicketEntity.id);
      expect(resultDto).toHaveProperty(
        'ticketCode',
        mockTicketEntity.ticketCode,
      );
      expect(resultDto).toHaveProperty('price', mockTicketEntity.price);
      expect(resultDto).toHaveProperty('seat', mockTicketEntity.seat);
      expect(resultDto).toHaveProperty('status', mockTicketEntity.status);
    });

    it('should exclude properties not exposed in the DTO', () => {
      const resultDto = TicketMapper.toResponseDto(mockTicketEntity);

      // Asegurarse de que las propiedades sensibles o internas NO estén presentes
      expect(resultDto).not.toHaveProperty('qrCodeHash');
      expect(resultDto).not.toHaveProperty('purchase');
      expect(resultDto).not.toHaveProperty('ticketType');
    });

    it('should correctly map a ticket that has been redeemed', () => {
      const redeemedTicket: Ticket = {
        ...mockTicketEntity,
        status: TicketStatus.REDEEMED,
      };
      const resultDto = TicketMapper.toResponseDto(redeemedTicket);

      expect(resultDto.status).toBe(TicketStatus.REDEEMED);
    });

    it('should handle numeric values correctly, including zero and decimals', () => {
      const ticketWithZeroPrice: Ticket = { ...mockTicketEntity, price: 0 };
      const dtoZero = TicketMapper.toResponseDto(ticketWithZeroPrice);
      expect(dtoZero.price).toBe(0);

      const ticketWithDecimal: Ticket = { ...mockTicketEntity, price: 123.45 };
      const dtoDecimal = TicketMapper.toResponseDto(ticketWithDecimal);
      expect(dtoDecimal.price).toBe(123.45);
    });
  });
});
