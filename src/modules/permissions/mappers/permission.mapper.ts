import { plainToInstance } from 'class-transformer';
import { Permission } from '../entities/permission.entity';
import { CreatePermissionDto } from '../dtos/create-permission.dto';
import { UpdatePermissionDto } from '../dtos/update-permission.dto';
import { ResponsePermissionDto } from '../dtos/response-permission.dto';

export class PermissionMapper {
  static toEntity(createPermissionDto: CreatePermissionDto): Permission {
    const permission = new Permission();
    permission.name = createPermissionDto.name;

    if (createPermissionDto.description) {
      permission.description = createPermissionDto.description;
    }

    return permission;
  }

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

  static toResponseDtoList(permissions: Permission[]): ResponsePermissionDto[] {
    return permissions.map((permission) => this.toResponseDto(permission));
  }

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
