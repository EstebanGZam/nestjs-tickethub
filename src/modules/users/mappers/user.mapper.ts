import { plainToInstance } from 'class-transformer';
import { User } from '../entities/user.entity';
import { CreateUserDto } from '../dtos/create-user.dto';
import { UpdateUserDto } from '../dtos/update-user.dto';
import { ResponseUserDto } from '../dtos/response-user.dto';
import { RoleMapper } from '../../roles/mappers/role.mapper';

/**
 * Utility class for mapping between User entities and DTOs.
 * Provides static methods for entity creation, update, and response transformation.
 */
export class UserMapper {
  /**
   * Maps a CreateUserDto and hashed password to a new User entity instance.
   * @param createUserDto - The DTO containing user creation data.
   * @param hashedPassword - The securely hashed password string.
   * @returns User entity instance ready for persistence.
   */
  static toEntity(createUserDto: CreateUserDto, hashedPassword: string): User {
    const user = new User();
    user.firstName = createUserDto.firstName;
    user.lastName = createUserDto.lastName;
    user.email = createUserDto.email;
    user.passwordHash = hashedPassword;
    return user;
  }

  /**
   * Maps a User entity to a ResponseUserDto for API responses.
   * @param user - The User entity to transform.
   * @returns ResponseUserDto with public user data.
   */
  static toResponseDto(user: User): ResponseUserDto {
    // Mapea las entidades de roles a sus DTOs de respuesta
    const roles =
      user.userRoles?.map((userRole) => RoleMapper.toResponseDto(userRole.role)) ||
      [];

    return plainToInstance(
      ResponseUserDto,
      {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        createdAt: user.createdAt,
        roles: roles, // Se asigna el array de DTOs de roles
      },
      { excludeExtraneousValues: true },
    );
  }

  /**
   * Maps an array of User entities to an array of ResponseUserDto objects.
   * @param users - Array of User entities.
   * @returns Array of ResponseUserDto objects.
   */
  static toResponseDtoList(users: User[]): ResponseUserDto[] {
    return users.map((user) => this.toResponseDto(user));
  }

  /**
   * Updates a User entity with values from an UpdateUserDto and optional new hashed password.
   * Only provided fields are updated.
   * @param user - The User entity to update.
   * @param updateUserDto - DTO with fields to update.
   * @param hashedPassword - Optional new hashed password.
   * @returns The updated User entity.
   */
  static updateEntity(
    user: User,
    updateUserDto: UpdateUserDto,
    hashedPassword?: string,
  ): User {
    if (updateUserDto.firstName !== undefined) {
      user.firstName = updateUserDto.firstName;
    }

    if (updateUserDto.lastName !== undefined) {
      user.lastName = updateUserDto.lastName;
    }

    if (updateUserDto.email !== undefined) {
      user.email = updateUserDto.email;
    }

    if (hashedPassword !== undefined) {
      user.passwordHash = hashedPassword;
    }

    return user;
  }
}