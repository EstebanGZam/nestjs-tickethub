import { plainToInstance } from 'class-transformer';
import { User } from '../entities/user.entity';
import { CreateUserDto } from '../dtos/create-user.dto';
import { UpdateUserDto } from '../dtos/update-user.dto';
import { ResponseUserDto } from '../dtos/response-user.dto';
import { ResponseRoleDto } from '../../roles/dtos/response-role.dto';
import { RolePermission } from '../../roles/entities/role-permission.entity';

/**
 * Utilidades de mapeo entre entidades User y DTOs.
 */
export class UserMapper {
  /**
   * Convierte CreateUserDto + password hasheado en entidad User.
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
   * Mapea una entidad User a ResponseUserDto para respuestas de API.
   * Incluye roleIds y roles (id, name, description, permissionIds).
   * Para poblar permissionIds debes cargar relaciones hasta permission en la consulta.
   */
  static toResponseDto(user: User): ResponseUserDto {
    const roleIds =
      user.userRoles?.map((ur) => ur.role?.id).filter(Boolean) ?? [];

    const roles: ResponseRoleDto[] = (user.userRoles ?? [])
      .map((ur) => {
        const role = ur.role;
        if (!role) return null;

        // Intenta extraer los ids de permisos si fueron cargados
        // role.rolePermissions?.permission.id  o  role.rolePermissions?.permissionId
        const permissionIds =
          role.rolePermissions
            ?.map((rp: RolePermission) => {
              return rp.permissionId ?? rp.permission?.id ?? undefined;
            })
            .filter((id): id is string => Boolean(id)) ?? [];

        return plainToInstance(
          ResponseRoleDto,
          {
            id: role.id,
            name: role.name,
            description: role.description ?? undefined,
            permissionIds,
          },
          { excludeExtraneousValues: true },
        );
      })
      .filter(Boolean) as ResponseRoleDto[];

    return plainToInstance(
      ResponseUserDto,
      {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        createdAt: user.createdAt,
        isBlocked: user.isBlocked ?? false,
        roleIds,
        roles, // asegúrate de tener @Expose() en ResponseUserDto.roles
      },
      { excludeExtraneousValues: true },
    );
  }

  /**
   * Lista de usuarios a lista de DTOs.
   */
  static toResponseDtoList(users: User[]): ResponseUserDto[] {
    return users.map((u) => this.toResponseDto(u));
  }

  /**
   * Actualiza entidad User con UpdateUserDto y password opcional.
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
