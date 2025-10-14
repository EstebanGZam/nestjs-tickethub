import { UserMapper } from './user.mapper';
import { CreateUserDto } from '../dtos/create-user.dto';
import { User } from '../entities/user.entity';
import { UpdateUserDto } from '../dtos/update-user.dto';
import { ResponseUserDto } from '../dtos/response-user.dto';
import { UserRole } from '../entities/user-role.entity';

describe('UserMapper', () => {
  describe('toEntity', () => {
    it('should map a CreateUserDto to a User entity', () => {
      const createDto: CreateUserDto = {
        firstName: 'John',
        lastName: 'Doe',
        email: 'john.doe@example.com',
        password: 'Password123!',
      };
      const hashedPassword = 'hashedPassword';
      const entity = UserMapper.toEntity(createDto, hashedPassword);

      expect(entity).toBeInstanceOf(User);
      expect(entity.firstName).toBe(createDto.firstName);
      expect(entity.email).toBe(createDto.email);
      expect(entity.passwordHash).toBe(hashedPassword);
    });
  });

  describe('updateEntity', () => {
    let entity: User;

    beforeEach(() => {
      entity = new User();
      entity.id = '1';
      entity.firstName = 'Original';
      entity.lastName = 'Name';
      entity.email = 'original@test.com';
      entity.passwordHash = 'oldHash';
    });

    it('should update all provided fields including password', () => {
      const updateDto: UpdateUserDto = {
        firstName: 'New',
        lastName: 'Name',
        email: 'new@test.com',
      };
      const newHash = 'newHashedPassword';
      const updated = UserMapper.updateEntity(entity, updateDto, newHash);

      expect(updated.firstName).toBe('New');
      expect(updated.email).toBe('new@test.com');
      expect(updated.passwordHash).toBe(newHash);
    });

    it('should not update password if not provided', () => {
      const updateDto: UpdateUserDto = { firstName: 'New Name Only' };
      const updated = UserMapper.updateEntity(entity, updateDto);

      expect(updated.firstName).toBe('New Name Only');
      expect(updated.passwordHash).toBe('oldHash');
    });
  });

  describe('toResponseDto', () => {
    it('should map a User entity to a ResponseUserDto', () => {
      const user = new User();
      user.id = '1';
      user.firstName = 'John';
      user.lastName = 'Doe';
      user.email = 'john@test.com';
      user.createdAt = new Date();
      user.userRoles = [{ role: { id: 'role-1' } }] as UserRole[];

      const dto = UserMapper.toResponseDto(user);

      expect(dto).toBeInstanceOf(ResponseUserDto);
      expect(dto.id).toBe('1');
      expect(dto.firstName).toBe('John');
      expect(dto).not.toHaveProperty('passwordHash');
      expect(dto.roleIds).toEqual(['role-1']);
    });

    it('should handle a user with no roles', () => {
      const user = new User();
      user.id = '2';
      user.userRoles = [];

      const dto = UserMapper.toResponseDto(user);
      expect(dto.roleIds).toEqual([]);
    });
  });

  describe('toResponseDtoList', () => {
    it('should map an array of User entities to an array of DTOs', () => {
      const user1 = new User();
      const user2 = new User();
      const dtoList = UserMapper.toResponseDtoList([user1, user2]);
      expect(dtoList.length).toBe(2);
      expect(dtoList[0]).toBeInstanceOf(ResponseUserDto);
    });
  });
});
