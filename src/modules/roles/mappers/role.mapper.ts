import { plainToInstance } from 'class-transformer';
import { Role } from '../entities/role.entity';
import { CreateRoleDto } from '../dtos/create-role.dto';
import { UpdateRoleDto } from '../dtos/update-role.dto';
import { ResponseRoleDto } from '../dtos/response-role.dto';
import { PermissionMapper } from '../../permissions/mappers/permission.mapper';

/**
 * Utility class for mapping between Role entities and DTOs.
 * Provides static methods for entity creation, update, and response transformation.
 */
export class RoleMapper {
  /**
   * Maps a CreateRoleDto to a new Role entity instance.
   * @param createRoleDto - The DTO containing role creation data.
   * @returns Role entity instance ready for persistence.
   */
  static toEntity(createRoleDto: CreateRoleDto): Role {
    const role = new Role();
    role.name = createRoleDto.name;

    if (createRoleDto.description) {
      role.description = createRoleDto.description;
    }

    return role;
  }

  /**
   * Maps a Role entity to a ResponseRoleDto for API responses.
   * @param role - The Role entity to transform.
   * @returns ResponseRoleDto with public role data.
   */
  static toResponseDto(role: Role): ResponseRoleDto {
    // Mapea las entidades de permisos a sus DTOs de respuesta
    const permissions =
      role.rolePermissions?.map((rp) =>
        PermissionMapper.toResponseDto(rp.permission),
      ) || [];

    return plainToInstance(
      ResponseRoleDto,
      {
        id: role.id,
        name: role.name,
        description: role.description,
        permissions: permissions, // Se asigna el array de DTOs de permisos
      },
      { excludeExtraneousValues: true },
    );
  }

  /**
   * Maps an array of Role entities to an array of ResponseRoleDto objects.
   * @param roles - Array of Role entities.
   * @returns Array of ResponseRoleDto objects.
   */
  static toResponseDtoList(roles: Role[]): ResponseRoleDto[] {
    return roles.map((role) => this.toResponseDto(role));
  }

  /**
   * Updates a Role entity with values from an UpdateRoleDto.
   * Only provided fields are updated.
   * @param role - The Role entity to update.
   * @param updateRoleDto - DTO with fields to update.
   * @returns The updated Role entity.
   */
  static updateEntity(role: Role, updateRoleDto: UpdateRoleDto): Role {
    if (updateRoleDto.name !== undefined) {
      role.name = updateRoleDto.name;
    }

    if (updateRoleDto.description !== undefined) {
      role.description = updateRoleDto.description;
    }

    return role;
  }
}