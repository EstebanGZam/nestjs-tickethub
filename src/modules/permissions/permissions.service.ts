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

/**
 * Service for managing permissions.
 * Handles creation, retrieval, update, and deletion of permissions, as well as validation logic.
 */
@Injectable()
export class PermissionsService {
  constructor(
    @InjectRepository(Permission)
    private readonly permissionRepo: Repository<Permission>,

    @InjectRepository(RolePermission)
    private readonly rolePermissionRepo: Repository<RolePermission>,
  ) {}

  /**
   * Creates a new permission.
   * Throws ConflictException if the permission name already exists.
   * @param createPermissionDto DTO containing permission name and description.
   * @returns The created permission as a response DTO.
   */
  async create(
    createPermissionDto: CreatePermissionDto,
  ): Promise<ResponsePermissionDto> {
    await this.validateNameNotExists(createPermissionDto.name);
    const permission = PermissionMapper.toEntity(createPermissionDto);
    const saved = await this.permissionRepo.save(permission);
    return PermissionMapper.toResponseDto(saved);
  }

  /**
   * Retrieves all permissions, ordered by name.
   * @returns Array of response DTOs for all permissions.
   */
  async findAll(): Promise<ResponsePermissionDto[]> {
    const permissions = await this.permissionRepo.find({
      order: { name: 'ASC' },
    });
    return PermissionMapper.toResponseDtoList(permissions);
  }

  /**
   * Retrieves a single permission by its ID.
   * Throws NotFoundException if the permission does not exist.
   * @param id The UUID of the permission to retrieve.
   * @returns The permission as a response DTO.
   */
  async findOne(id: string): Promise<ResponsePermissionDto> {
    const permission = await this.findEntityById(id);
    return PermissionMapper.toResponseDto(permission);
  }

  /**
   * Updates an existing permission's name or description.
   * Throws NotFoundException if the permission does not exist.
   * Throws ConflictException if the new name is already in use.
   * @param id The UUID of the permission to update.
   * @param updatePermissionDto DTO with updated name or description.
   * @returns The updated permission as a response DTO.
   */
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

  /**
   * Deletes a permission by its ID.
   * Throws NotFoundException if the permission does not exist.
   * Throws ConflictException if the permission is assigned to any roles.
   * @param id The UUID of the permission to delete.
   */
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

  /**
   * Finds a permission entity by its ID.
   * Throws NotFoundException if not found.
   * @param id The UUID of the permission.
   * @returns The Permission entity.
   */
  private async findEntityById(id: string): Promise<Permission> {
    const permission = await this.permissionRepo.findOne({ where: { id } });
    if (!permission) {
      throw new NotFoundException(`Permission with ID ${id} not found`);
    }
    return permission;
  }

  /**
   * Validates that a permission name does not already exist in the database.
   * Throws ConflictException if the name is already in use.
   * @param name The permission name to check.
   */
  private async validateNameNotExists(name: string): Promise<void> {
    const existing = await this.permissionRepo.findOne({ where: { name } });
    if (existing) {
      throw new ConflictException('Permission name already in use');
    }
  }
}
