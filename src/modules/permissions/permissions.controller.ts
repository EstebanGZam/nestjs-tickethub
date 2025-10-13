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
import { PermissionsService } from './permissions.service';
import { CreatePermissionDto } from './dtos/create-permission.dto';
import { UpdatePermissionDto } from './dtos/update-permission.dto';
import { ResponsePermissionDto } from './dtos/response-permission.dto';
import { UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from 'src/modules/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/modules/auth/guards/roles.guard';
import { Role } from 'src/modules/auth/decorators/role.decorator';

@ApiTags('Permissions')
@Controller('permissions')
export class PermissionsController {
  constructor(private readonly permissionsService: PermissionsService) {}

  //   @UseGuards(JwtAuthGuard, RolesGuard)
  //   @Role('ADMINISTRATOR')
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new permission' })
  @ApiResponse({
    status: 201,
    description: 'Permission created successfully',
    type: ResponsePermissionDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'Permission name already in use' })
  async create(
    @Body() createPermissionDto: CreatePermissionDto,
  ): Promise<ResponsePermissionDto> {
    return this.permissionsService.create(createPermissionDto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Role('ADMINISTRATOR')
  @Get()
  @ApiOperation({ summary: 'Get all permissions' })
  @ApiResponse({
    status: 200,
    description: 'Permissions retrieved successfully',
    type: [ResponsePermissionDto],
  })
  async findAll(): Promise<ResponsePermissionDto[]> {
    return this.permissionsService.findAll();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Role('ADMINISTRATOR')
  @Get(':id')
  @ApiOperation({ summary: 'Get permission by ID' })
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

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Role('ADMINISTRATOR')
  @Patch(':id')
  @ApiOperation({ summary: 'Update permission by ID' })
  @ApiResponse({
    status: 200,
    description: 'Permission updated successfully',
    type: ResponsePermissionDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiNotFoundResponse({ description: 'Permission not found' })
  @ApiConflictResponse({ description: 'Permission name already in use' })
  async update(
    @Param('id', new ParseUUIDPipe()) id: string,
    @Body() updatePermissionDto: UpdatePermissionDto,
  ): Promise<ResponsePermissionDto> {
    return this.permissionsService.update(id, updatePermissionDto);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Role('ADMINISTRATOR')
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete permission by ID' })
  @ApiResponse({ status: 204, description: 'Permission deleted successfully' })
  @ApiNotFoundResponse({ description: 'Permission not found' })
  async remove(@Param('id', new ParseUUIDPipe()) id: string): Promise<void> {
    await this.permissionsService.remove(id);
  }
}
