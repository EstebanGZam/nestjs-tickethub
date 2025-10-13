import { plainToInstance } from 'class-transformer';
import { Role } from '../entities/role.entity';
import { CreateRoleDto } from '../dtos/create-role.dto';
import { UpdateRoleDto } from '../dtos/update-role.dto';
import { ResponseRoleDto } from '../dtos/response-role.dto';

export class RoleMapper {
  static toEntity(createRoleDto: CreateRoleDto): Role {
    const role = new Role();
    role.name = createRoleDto.name;

    if (createRoleDto.description) {
      role.description = createRoleDto.description;
    }

    return role;
  }

  static toResponseDto(role: Role): ResponseRoleDto {
    return plainToInstance(
      ResponseRoleDto,
      {
        id: role.id,
        name: role.name,
        description: role.description,
        permissionIds:
          role.rolePermissions?.map((rp) => rp.permission.id) || [],
      },
      { excludeExtraneousValues: true },
    );
  }

  static toResponseDtoList(roles: Role[]): ResponseRoleDto[] {
    return roles.map((role) => this.toResponseDto(role));
  }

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
