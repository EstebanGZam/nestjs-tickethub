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

  async findAll(): Promise<ResponseRoleDto[]> {
    const roles = await this.roleRepo.find({
      relations: ['rolePermissions', 'rolePermissions.permission'],
      order: { name: 'ASC' },
    });
    return RoleMapper.toResponseDtoList(roles);
  }

  async findOne(id: string): Promise<ResponseRoleDto> {
    const role = await this.findEntityById(id);
    return RoleMapper.toResponseDto(role);
  }

  async update(
    id: string,
    updateRoleDto: UpdateRoleDto,
  ): Promise<ResponseRoleDto> {
    const role = await this.findEntityById(id);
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

  async remove(id: string): Promise<void> {
    const role = await this.findEntityById(id);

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

  private async validateNameNotExists(name: string): Promise<void> {
    const existing = await this.roleRepo.findOne({ where: { name } });
    if (existing) {
      throw new ConflictException('Role name already in use');
    }
  }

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
