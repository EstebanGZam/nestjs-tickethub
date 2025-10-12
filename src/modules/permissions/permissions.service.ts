import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Permission } from './entities/permission.entity';
import { CreatePermissionDto } from './dtos/create-permission.dto';
import { UpdatePermissionDto } from './dtos/update-permission.dto';
import { ResponsePermissionDto } from './dtos/response-permission.dto';
import { PermissionMapper } from './mappers/permission.mapper';
import { RolePermission } from '../roles/entities/role-permission.entity';

@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepo: Repository<Permission>,

    @InjectRepository(RolePermission)
    private readonly rolePermissionRepo: Repository<RolePermission>,
  ) {}

  async create(
    createPermissionDto: CreatePermissionDto,
  ): Promise<ResponsePermissionDto> {
    await this.validateNameNotExists(createPermissionDto.name);
    const permission = PermissionMapper.toEntity(createPermissionDto);
    const saved = await this.permissionRepo.save(permission);
    return PermissionMapper.toResponseDto(saved);
  }

  async findAll(): Promise<ResponsePermissionDto[]> {
    const permissions = await this.permissionRepo.find({
      order: { name: 'ASC' },
    });
    return PermissionMapper.toResponseDtoList(permissions);
  }

  async findOne(id: string): Promise<ResponsePermissionDto> {
    const permission = await this.findEntityById(id);
    return PermissionMapper.toResponseDto(permission);
  }

  async update(
    id: string,
    updatePermissionDto: UpdatePermissionDto,
  ): Promise<ResponsePermissionDto> {
    const permission = await this.findEntityById(id);
    if (
      updatePermissionDto.name &&
      updatePermissionDto.name !== permission.name
    ) {
      await this.validateNameNotExists(updatePermissionDto.name);
    }
    PermissionMapper.updateEntity(permission, updatePermissionDto);
    const updated = await this.permissionRepo.save(permission);
    return PermissionMapper.toResponseDto(updated);
  }

  async remove(id: string): Promise<void> {
    const permission = await this.findEntityById(id);

    const usageCount = await this.rolePermissionRepo.count({
      where: { permissionId: id },
    });

    if (usageCount > 0) {
      throw new ConflictException(
        `The permission ${permission.name} cannot be removed because it is assigned to ${usageCount} role(s)`,
      );
    }
    await this.permissionRepo.remove(permission);
  }

  private async findEntityById(id: string): Promise<Permission> {
    const permission = await this.permissionRepo.findOne({ where: { id } });
    if (!permission) {
      throw new NotFoundException(`Permission with ID ${id} not found`);
    }
    return permission;
  }

  private async validateNameNotExists(name: string): Promise<void> {
    const existing = await this.permissionRepo.findOne({ where: { name } });
    if (existing) {
      throw new ConflictException('Permission name already in use');
    }
  }
}
