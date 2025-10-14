import { plainToInstance } from 'class-transformer';
import { Permission } from '../entities/permission.entity';
import { CreatePermissionDto } from '../dtos/create-permission.dto';
import { UpdatePermissionDto } from '../dtos/update-permission.dto';
import { ResponsePermissionDto } from '../dtos/response-permission.dto';

/**
 * Utility class for mapping between Permission entities and DTOs.
 * Provides static methods for entity creation, update, and response transformation.
 */
export class PermissionMapper {
  /**
   * Maps a CreatePermissionDto to a new Permission entity instance.
   * @param createPermissionDto - The DTO containing permission creation data.
   * @returns Permission entity instance ready for persistence.
   */
  static toEntity(createPermissionDto: CreatePermissionDto): Permission {
    const permission = new Permission();
    permission.name = createPermissionDto.name;

    if (createPermissionDto.description) {
      permission.description = createPermissionDto.description;
    }

    return permission;
  }

  /**
   * Maps a Permission entity to a ResponsePermissionDto for API responses.
   * @param permission - The Permission entity to transform.
   * @returns ResponsePermissionDto with public permission data.
   */
  static toResponseDto(permission: Permission): ResponsePermissionDto {
    return plainToInstance(
      ResponsePermissionDto,
      {
        id: permission.id,
        name: permission.name,
        description: permission.description,
      },
      { excludeExtraneousValues: true },
    );
  }

  /**
   * Maps an array of Permission entities to an array of ResponsePermissionDto objects.
   * @param permissions - Array of Permission entities.
   * @returns Array of ResponsePermissionDto objects.
   */
  static toResponseDtoList(permissions: Permission[]): ResponsePermissionDto[] {
    return permissions.map((permission) => this.toResponseDto(permission));
  }

  /**
   * Updates a Permission entity with values from an UpdatePermissionDto.
   * Only provided fields are updated.
   * @param permission - The Permission entity to update.
   * @param updatePermissionDto - DTO with fields to update.
   * @returns The updated Permission entity.
   */
  static updateEntity(
    permission: Permission,
    updatePermissionDto: UpdatePermissionDto,
  ): Permission {
    if (updatePermissionDto.name !== undefined) {
      permission.name = updatePermissionDto.name;
    }

    if (updatePermissionDto.description !== undefined) {
      permission.description = updatePermissionDto.description;
    }

    return permission;
  }
}
