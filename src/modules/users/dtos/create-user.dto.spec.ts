import { CreateUserDto } from './create-user.dto';
import { validate } from 'class-validator';

describe('CreateUserDto', () => {
  it('should pass validation without optional roleIds', async () => {
    const dto = new CreateUserDto();
    dto.firstName = 'Jane';
    dto.lastName = 'Doe';
    dto.email = 'jane.doe@example.com';
    dto.password = 'AnotherValidPass1$';

    const errors = await validate(dto);
    expect(errors.length).toBe(0);
  });

  it('should fail validation if required fields are missing', async () => {
    const dto = new CreateUserDto();
    const errors = await validate(dto);
    expect(errors.length).toBe(4); // firstName, lastName, email, password are required
    const properties = errors.map((e) => e.property);
    expect(properties).toContain('firstName');
    expect(properties).toContain('lastName');
    expect(properties).toContain('email');
    expect(properties).toContain('password');
  });

  it('should fail validation for an invalid email format', async () => {
    const dto = new CreateUserDto();
    dto.firstName = 'John';
    dto.lastName = 'Doe';
    dto.email = 'not-a-valid-email';
    dto.password = 'Password123!';

    const errors = await validate(dto);
    expect(errors.length).toBe(1);
    expect(errors[0].property).toBe('email');
  });

  it('should fail validation for a weak password', async () => {
    const dto = new CreateUserDto();
    dto.firstName = 'John';
    dto.lastName = 'Doe';
    dto.email = 'john.doe@example.com';
    dto.password = 'weak';

    const errors = await validate(dto);
    expect(errors.length).toBe(1);
    expect(errors[0].property).toBe('password');
  });

  it('should fail validation if roleIds contains a non-UUID value', async () => {
    const dto = new CreateUserDto();
    dto.firstName = 'John';
    dto.lastName = 'Doe';
    dto.email = 'john.doe@example.com';
    dto.password = 'Password123!';
    dto.roleIds = ['this-is-not-a-uuid'];

    const errors = await validate(dto);
    expect(errors.length).toBe(1);
    expect(errors[0].property).toBe('roleIds');
  });
});
