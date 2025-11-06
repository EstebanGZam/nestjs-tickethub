import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  HttpCode,
  HttpStatus,
  ParseUUIDPipe,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBadRequestResponse,
  ApiNotFoundResponse,
  ApiConflictResponse,
  ApiBody,
} from '@nestjs/swagger';
import { RolesService } from './roles.service';
import { CreateRoleDto } from './dtos/create-role.dto';
import { UpdateRoleDto } from './dtos/update-role.dto';
import { ResponseRoleDto } from './dtos/response-role.dto';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/modules/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from 'src/modules/auth/guards/permissions.guard';
import { RequirePermission } from 'src/modules/auth/decorators/permissions.decorator';
import { PermissionEnum } from 'src/modules/auth/enums/permissions.enum';

/**
 * Controller for managing roles and their permissions.
 * All endpoints require ADMIN privileges.
 */
@ApiTags('Roles')
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

  /**
   * Get public roles available for registration (BUYER, ORGANIZER)
   * No authentication required
   */
  @Get('public')
  @ApiOperation({
    summary: 'Get public roles for registration (no auth required)',
  })
  @ApiResponse({
    status: 200,
    description: 'Public roles retrieved successfully',
    type: [ResponseRoleDto],
  })
  async getPublicRoles(): Promise<ResponseRoleDto[]> {
    return this.rolesService.findPublicRoles();
  }

  /**
   * Get roles available for admin user creation (BUYER, ORGANIZER, STAFF)
   * Requires MANAGE_ROLES permission
   */
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_ROLES)
  @Get('admin-creatable')
  @ApiOperation({ summary: 'Get roles for admin user creation (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'Admin-creatable roles retrieved successfully',
    type: [ResponseRoleDto],
  })
  async getAdminCreatableRoles(): Promise<ResponseRoleDto[]> {
    return this.rolesService.findAdminCreatableRoles();
  }

  /**
   * Creates a new role with the specified permissions.
   * @param createRoleDto DTO containing role name, description, and permission IDs.
   * @returns The created role as a response DTO.
   */
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_ROLES)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new role (ADMIN only)' })
  @ApiResponse({
    status: 201,
    description: 'Role created successfully',
    type: ResponseRoleDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'Role name already in use' })
  @ApiBody({
    type: CreateRoleDto,
    description: 'Role creation payload',
    examples: {
      basic: {
        summary: 'Basic example',
        value: {
          name: 'admin',
          description: 'Administrator role with full permissions',
          permissionIds: ['c1b2a3d4-5678-4e9f-8a2b-1234567890cd'],
        },
      },
    },
  })
  async create(@Body() createRoleDto: CreateRoleDto): Promise<ResponseRoleDto> {
    return this.rolesService.create(createRoleDto);
  }

  /**
   * Retrieves all roles in the system.
   * @returns Array of response DTOs for all roles.
   */
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_ROLES)
  @Get()
  @ApiOperation({ summary: 'Get all roles (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'Roles retrieved successfully',
    type: [ResponseRoleDto],
  })
  async findAll(): Promise<ResponseRoleDto[]> {
    return this.rolesService.findAll();
  }

  /**
   * Retrieves a role by its ID.
   * @param id UUID of the role to retrieve.
   * @returns The role as a response DTO.
   */
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_ROLES)
  @Get(':id')
  @ApiOperation({ summary: 'Get role by ID (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'Role found',
    type: ResponseRoleDto,
  })
  @ApiNotFoundResponse({ description: 'Role not found' })
  @ApiBadRequestResponse({ description: 'Invalid UUID format' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseRoleDto> {
    return this.rolesService.findOne(id);
  }

  /**
   * Updates an existing role's name, description, or permissions.
   * @param id UUID of the role to update.
   * @param updateRoleDto DTO with updated name, description, or permission IDs.
   * @returns The updated role as a response DTO.
   */
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_ROLES)
  @Patch(':id')
  @ApiOperation({ summary: 'Update role (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'Role updated successfully',
    type: ResponseRoleDto,
  })
  @ApiNotFoundResponse({ description: 'Role not found' })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'Role name already in use' })
  @ApiBody({
    type: UpdateRoleDto,
    description: 'Role update payload',
    examples: {
      update: {
        summary: 'Update example',
        value: {
          name: 'manager',
          description: 'Manager role with limited permissions',
          permissionIds: ['c1b2a3d4-5678-4e9f-8a2b-1234567890cd'],
        },
      },
    },
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateRoleDto: UpdateRoleDto,
  ): Promise<ResponseRoleDto> {
    return this.rolesService.update(id, updateRoleDto);
  }

  /**
   * Deletes a role by its ID.
   * @param id UUID of the role to delete.
   */
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_ROLES)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete role (ADMIN only)' })
  @ApiResponse({ status: 204, description: 'Role deleted successfully' })
  @ApiNotFoundResponse({ description: 'Role not found' })
  @ApiBadRequestResponse({ description: 'Invalid UUID format' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.rolesService.remove(id);
  }
}
