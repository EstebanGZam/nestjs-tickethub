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

@ApiTags('Roles')
@Controller('roles')
export class RolesController {
  constructor(private readonly rolesService: RolesService) {}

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
  async create(@Body() createRoleDto: CreateRoleDto): Promise<ResponseRoleDto> {
    return this.rolesService.create(createRoleDto);
  }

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
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateRoleDto: UpdateRoleDto,
  ): Promise<ResponseRoleDto> {
    return this.rolesService.update(id, updateRoleDto);
  }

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
