import { plainToInstance } from 'class-transformer';
import { User } from '../entities/user.entity';
import { CreateUserDto } from '../dtos/create-user.dto';
import { UpdateUserDto } from '../dtos/update-user.dto';
import { ResponseUserDto } from '../dtos/response-user.dto';

export class UserMapper {
  static toEntity(createUserDto: CreateUserDto, hashedPassword: string): User {
    const user = new User();
    user.firstName = createUserDto.firstName;
    user.lastName = createUserDto.lastName;
    user.email = createUserDto.email;
    user.passwordHash = hashedPassword;
    return user;
  }

  static toResponseDto(user: User): ResponseUserDto {
    return plainToInstance(
      ResponseUserDto,
      {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        createdAt: user.createdAt,
        roleIds: user.userRoles?.map((userRole) => userRole.role.id) || [],
      },
      { excludeExtraneousValues: true },
    );
  }

  static toResponseDtoList(users: User[]): ResponseUserDto[] {
    return users.map((user) => this.toResponseDto(user));
  }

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
