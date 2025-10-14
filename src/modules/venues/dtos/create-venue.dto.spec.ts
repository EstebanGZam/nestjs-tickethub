import { validate } from 'class-validator';
import { CreateVenueDto } from './create-venue.dto';

describe('CreateVenueDto', () => {
  it('should pass validation with correct data', async () => {
    const dto = new CreateVenueDto();
    dto.name = 'Test Venue';
    dto.address = '123 Test St';
    dto.city = 'Testville';
    dto.maxCapacity = 1000;

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should fail validation when required fields are missing', async () => {
    const dto = new CreateVenueDto();
    const errors = await validate(dto);
    expect(errors.length).toBe(4);
    const properties = errors.map((e) => e.property);
    expect(properties).toContain('name');
    expect(properties).toContain('address');
    expect(properties).toContain('city');
    expect(properties).toContain('maxCapacity');
  });

  it('should fail if maxCapacity is not a positive integer', async () => {
    const dto = new CreateVenueDto();
    dto.name = 'Test Venue';
    dto.address = '123 Test St';
    dto.city = 'Testville';
    dto.maxCapacity = 0;

    const errors = await validate(dto);
    expect(errors.length).toBe(1);
    expect(errors[0].property).toBe('maxCapacity');
  });

  it('should fail if name is an empty string', async () => {
    const dto = new CreateVenueDto();
    dto.name = '';
    dto.address = '123 Test St';
    dto.city = 'Testville';
    dto.maxCapacity = 100;

    const errors = await validate(dto);
    expect(errors.length).toBe(1);
    expect(errors[0].property).toBe('name');
  });
});
