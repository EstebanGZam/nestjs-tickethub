import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Role } from './entities/role.entity';
import { RolePermission } from './entities/role-permission.entity';
import { CreateRoleDto } from './dtos/create-role.dto';
import { UpdateRoleDto } from './dtos/update-role.dto';
import { ResponseRoleDto } from './dtos/response-role.dto';
import { RoleMapper } from './mappers/role.mapper';
import { Permission } from '../permissions/entities/permission.entity';
import { UserRole } from '../users/entities/user-role.entity';

/**
 * Service for managing roles and their permissions.
 * Handles creation, retrieval, update, and deletion of roles, as well as validation logic.
 */
@Injectable()
export class RolesService {
  constructor(
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepo: Repository<Permission>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepo: Repository<RolePermission>,
    @InjectRepository(UserRole)
    private readonly userRoleRepo: Repository<UserRole>,
  ) {}

  /**
   * Creates a new role with the specified permissions.
   * Throws ConflictException if the role name already exists.
   * Throws BadRequestException if any permission does not exist.
   * @param createRoleDto - DTO containing role name and permission IDs.
   * @returns The created role as a response DTO.
   */
  async create(createRoleDto: CreateRoleDto): Promise<ResponseRoleDto> {
    await this.validateNameNotExists(createRoleDto.name);
    const permissions = await this.validatePermissions(
      createRoleDto.permissionIds,
    );
    const role = RoleMapper.toEntity(createRoleDto);
    const savedRole = await this.roleRepo.save(role);
    if (permissions.length > 0) {
      const rolePermissions = permissions.map((permission) =>
        this.rolePermissionRepo.create({
          roleId: savedRole.id,
          permissionId: permission.id,
        }),
      );
      await this.rolePermissionRepo.save(rolePermissions);
    }
    const roleWithPerms = await this.findEntityById(savedRole.id);
    return RoleMapper.toResponseDto(roleWithPerms);
  }

  /**
   * Retrieves all roles, including their permissions, ordered by name.
   * @returns Array of response DTOs for all roles.
   */
  async findAll(): Promise<ResponseRoleDto[]> {
    const roles = await this.roleRepo.find({
      relations: ['rolePermissions', 'rolePermissions.permission'],
      order: { name: 'ASC' },
    });
    return RoleMapper.toResponseDtoList(roles);
  }

  /**
   * Get roles available for public registration (BUYER, ORGANIZER)
   */
  async findPublicRoles(): Promise<ResponseRoleDto[]> {
    const roles = await this.roleRepo.find({
      where: [{ name: 'BUYER' }, { name: 'ORGANIZER' }],
      relations: ['rolePermissions', 'rolePermissions.permission'],
    });

    return RoleMapper.toResponseDtoList(roles);
  }

  /**
   * Get roles available for admin user creation (BUYER, ORGANIZER, STAFF)
   */
  async findAdminCreatableRoles(): Promise<ResponseRoleDto[]> {
    const roles = await this.roleRepo.find({
      where: [{ name: 'BUYER' }, { name: 'ORGANIZER' }, { name: 'STAFF' }],
      relations: ['rolePermissions', 'rolePermissions.permission'],
    });

    return RoleMapper.toResponseDtoList(roles);
  }

  /**
   * Retrieves a single role by its ID, including permissions.
   * Throws NotFoundException if the role does not exist.
   * @param id - The UUID of the role to retrieve.
   * @returns The role as a response DTO.
   */
  async findOne(id: string): Promise<ResponseRoleDto> {
    const role = await this.findEntityById(id);
    return RoleMapper.toResponseDto(role);
  }

  /**
   * Updates an existing role's name and/or permissions.
   * Throws NotFoundException if the role does not exist.
   * Throws ConflictException if the new name is already in use.
   * Throws BadRequestException if any permission does not exist or if the role is generic.
   * @param id - The UUID of the role to update.
   * @param updateRoleDto - DTO with updated name and/or permission IDs.
   * @returns The updated role as a response DTO.
   */
  async update(
    id: string,
    updateRoleDto: UpdateRoleDto,
  ): Promise<ResponseRoleDto> {
    const role = await this.findEntityById(id);

    // Prevent updating generic (system) roles
    if (role.isGeneric) {
      throw new BadRequestException(
        `The role ${role.name} is a system role and cannot be modified`,
      );
    }

    if (updateRoleDto.name && updateRoleDto.name !== role.name) {
      await this.validateNameNotExists(updateRoleDto.name);
    }
    const permissions = await this.validatePermissions(
      updateRoleDto.permissionIds,
    );
    RoleMapper.updateEntity(role, updateRoleDto);
    await this.roleRepo.save(role);
    if (updateRoleDto.permissionIds !== undefined) {
      await this.rolePermissionRepo.delete({ roleId: id });
      if (permissions.length > 0) {
        const rolePermissions = permissions.map((permission) =>
          this.rolePermissionRepo.create({
            roleId: id,
            permissionId: permission.id,
          }),
        );
        await this.rolePermissionRepo.save(rolePermissions);
      }
    }
    const updatedRole = await this.findEntityById(id);
    return RoleMapper.toResponseDto(updatedRole);
  }

  /**
   * Deletes a role by its ID.
   * Throws NotFoundException if the role does not exist.
   * Throws BadRequestException if the role is generic (system role).
   * Throws ConflictException if the role is assigned to any users.
   * @param id - The UUID of the role to delete.
   */
  async remove(id: string): Promise<void> {
    const role = await this.findEntityById(id);

    // Prevent deleting generic (system) roles
    if (role.isGeneric) {
      throw new BadRequestException(
        `The role ${role.name} is a system role and cannot be deleted`,
      );
    }

    const userCount = await this.userRoleRepo.count({
      where: { roleId: id },
    });

    if (userCount > 0) {
      throw new ConflictException(
        `The role ${role.name} cannot be deleted because it is assigned to ${userCount} user(s)`,
      );
    }

    await this.rolePermissionRepo.delete({ roleId: id });

    await this.roleRepo.remove(role);
  }

  /**
   * Finds a role entity by its ID, including permissions.
   * Throws NotFoundException if not found.
   * @param id - The UUID of the role.
   * @returns The Role entity.
   */
  private async findEntityById(id: string): Promise<Role> {
    const role = await this.roleRepo.findOne({
      where: { id },
      relations: ['rolePermissions', 'rolePermissions.permission'],
    });
    if (!role) {
      throw new NotFoundException(`Role with ID ${id} not found`);
    }
    return role;
  }

  /**
   * Validates that a role name does not already exist in the database.
   * Throws ConflictException if the name is already in use.
   * @param name - The role name to check.
   */
  private async validateNameNotExists(name: string): Promise<void> {
    const existing = await this.roleRepo.findOne({ where: { name } });
    if (existing) {
      throw new ConflictException('Role name already in use');
    }
  }

  /**
   * Validates that all provided permission IDs exist in the database.
   * Throws BadRequestException if any are missing.
   * @param permissionIds - Array of permission UUIDs to validate.
   * @returns Array of Permission entities.
   */
  private async validatePermissions(
    permissionIds?: string[],
  ): Promise<Permission[]> {
    if (!permissionIds || permissionIds.length === 0) {
      return [];
    }
    const permissions = await this.permissionRepo.find({
      where: { id: In(permissionIds) },
    });
    if (permissions.length !== permissionIds.length) {
      const foundIds = permissions.map((p) => p.id);
      const missing = permissionIds.filter((id) => !foundIds.includes(id));
      throw new BadRequestException(
        `The following permissions do not exist: ${missing.join(', ')}`,
      );
    }
    return permissions;
  }
}
