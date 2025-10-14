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
import { PermissionsService } from './permissions.service';
import { CreatePermissionDto } from './dtos/create-permission.dto';
import { UpdatePermissionDto } from './dtos/update-permission.dto';
import { ResponsePermissionDto } from './dtos/response-permission.dto';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/modules/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from 'src/modules/auth/guards/permissions.guard';
import { RequirePermission } from 'src/modules/auth/decorators/permissions.decorator';
import { PermissionEnum } from 'src/modules/auth/enums/permissions.enum';

@ApiTags('Permissions')
@Controller('permissions')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  /**
   * Creates a new permission.
   * @param createPermissionDto DTO containing permission name and description.
   * @returns The created permission as a response DTO.
   */
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_PERMISSIONS)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new permission (ADMIN only)' })
  @ApiResponse({
    status: 201,
    description: 'Permission created successfully',
    type: ResponsePermissionDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'Permission name already in use' })
  @ApiBody({
    type: CreatePermissionDto,
    description: 'Permission creation payload',
    examples: {
      basic: {
        summary: 'Basic example',
        value: {
          name: 'manage_users',
          description: 'Allows management of user accounts',
        },
      },
    },
  })
  async create(
    @Body() createPermissionDto: CreatePermissionDto,
  ): Promise<ResponsePermissionDto> {
    return this.permissionsService.create(createPermissionDto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_PERMISSIONS)
  @Get()
  @ApiOperation({ summary: 'Get all permissions (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'Permissions retrieved successfully',
    type: [ResponsePermissionDto],
  })
  async findAll(): Promise<ResponsePermissionDto[]> {
    return this.permissionsService.findAll();
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_PERMISSIONS)
  @Get(':id')
  @ApiOperation({ summary: 'Get permission by ID (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'Permission found',
    type: ResponsePermissionDto,
  })
  @ApiNotFoundResponse({ description: 'Permission not found' })
  async findOne(
    @Param('id', new ParseUUIDPipe()) id: string,
  ): Promise<ResponsePermissionDto> {
    return this.permissionsService.findOne(id);
  }

  /**
   * Updates an existing permission's name or description.
   * @param id UUID of the permission to update.
   * @param updatePermissionDto DTO with updated name or description.
   * @returns The updated permission as a response DTO.
   */
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_PERMISSIONS)
  @Patch(':id')
  @ApiOperation({ summary: 'Update permission by ID (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'Permission updated successfully',
    type: ResponsePermissionDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiNotFoundResponse({ description: 'Permission not found' })
  @ApiConflictResponse({ description: 'Permission name already in use' })
  @ApiBody({
    type: UpdatePermissionDto,
    description: 'Permission update payload',
    examples: {
      update: {
        summary: 'Update example',
        value: {
          name: 'manage_roles',
          description: 'Allows management of roles',
        },
      },
    },
  })
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updatePermissionDto: UpdatePermissionDto,
  ): Promise<ResponsePermissionDto> {
    return this.permissionsService.update(id, updatePermissionDto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.MANAGE_PERMISSIONS)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete permission by ID (ADMIN only)' })
  @ApiResponse({ status: 204, description: 'Permission deleted successfully' })
  @ApiNotFoundResponse({ description: 'Permission not found' })
  async remove(@Param('id', new ParseUUIDPipe()) id: string): Promise<void> {
    await this.permissionsService.remove(id);
  }
}
