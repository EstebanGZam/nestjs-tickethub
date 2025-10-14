import { Venue } from './venue.entity';
import { Event } from '../../events/entities/event.entity';

describe('VenueEntity', () => {
  it('should create an instance of Venue', () => {
    const venue = new Venue();
    expect(venue).toBeDefined();
  });

  it('should assign properties correctly', () => {
    const venue = new Venue();
    const now = new Date();
    venue.id = 'venue-uuid';
    venue.name = 'Grand Arena';
    venue.address = '123 Main St';
    venue.city = 'Metropolis';
    venue.maxCapacity = 50000;
    venue.createdAt = now;
    venue.updatedAt = now;
    venue.events = [new Event()];

    expect(venue.id).toBe('venue-uuid');
    expect(venue.name).toBe('Grand Arena');
    expect(venue.maxCapacity).toBe(50000);
    expect(venue.events).toBeInstanceOf(Array);
  });
});
