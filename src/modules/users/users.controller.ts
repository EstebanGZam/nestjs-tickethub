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
  UseGuards,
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
import { UsersService } from './users.service';
import { CreateUserDto } from './dtos/create-user.dto';
import { UpdateUserDto } from './dtos/update-user.dto';
import { ResponseUserDto } from './dtos/response-user.dto';
import { JwtAuthGuard } from 'src/modules/auth/guards/jwt-auth.guard';
import { PermissionsGuard } from 'src/modules/auth/guards/permissions.guard';
import { RequirePermission } from 'src/modules/auth/decorators/permissions.decorator';
import { PermissionEnum } from 'src/modules/auth/enums/permissions.enum';

@ApiTags('Users')
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  /**
   * Creates a new user and assigns roles.
   * Only accessible by administrators.
   */
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.CREATE_USER)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new user (ADMIN only)' })
  @ApiResponse({
    status: 201,
    description: 'User created successfully',
    type: ResponseUserDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'Email already in use' })
  @ApiBody({
    type: CreateUserDto,
    description: 'User creation payload',
    examples: {
      basic: {
        summary: 'Basic example',
        value: {
          email: 'newuser@tickethub.com',
          password: 'Password123!',
          firstName: 'Juan',
          lastName: 'Pérez',
          roleIds: ['role-uuid-1', 'role-uuid-2'],
        },
      },
    },
  })
  async create(@Body() createUserDto: CreateUserDto): Promise<ResponseUserDto> {
    return this.usersService.create(createUserDto);
  }

  /**
   * Retrieves all registered users.
   * Only accessible by administrators.
   */
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.VIEW_USERS)
  @Get()
  @ApiOperation({ summary: 'Get all users (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'Users retrieved successfully',
    type: [ResponseUserDto],
  })
  async findAll(): Promise<ResponseUserDto[]> {
    return this.usersService.findAll();
  }

  /**
   * Retrieves a user by their ID.
   */
  @UseGuards(JwtAuthGuard)
  @Get(':id')
  @ApiOperation({ summary: 'Get user by ID' })
  @ApiResponse({
    status: 200,
    description: 'User found',
    type: ResponseUserDto,
  })
  @ApiNotFoundResponse({ description: 'User not found' })
  @ApiBadRequestResponse({ description: 'Invalid UUID format' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseUserDto> {
    return this.usersService.findOne(id);
  }

  /**
   * Retrieves a user by their email.
   */
  @UseGuards(JwtAuthGuard)
  @Get('email/:email')
  @ApiOperation({ summary: 'Get user by email' })
  @ApiResponse({
    status: 200,
    description: 'User found',
    type: ResponseUserDto,
  })
  @ApiNotFoundResponse({ description: 'User not found' })
  async findByEmail(@Param('email') email: string): Promise<ResponseUserDto> {
    return this.usersService.findByEmail(email);
  }

  /**
   * Updates user data.
   * Only accessible by administrators.
   */
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.UPDATE_USER)
  @Patch(':id')
  @ApiOperation({ summary: 'Update user (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'User updated successfully',
    type: ResponseUserDto,
  })
  @ApiNotFoundResponse({ description: 'User not found' })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'Email already in use' })
  @ApiBody({
    type: UpdateUserDto,
    description: 'User update payload',
    examples: {
      update: {
        summary: 'Update example',
        value: {
          email: 'updated@tickethub.com',
          firstName: 'NuevoNombre',
          lastName: 'NuevoApellido',
          password: 'NewPassword123!',
          roleIds: ['role-uuid-1'],
        },
      },
    },
  })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateUserDto: UpdateUserDto,
  ): Promise<ResponseUserDto> {
    return this.usersService.update(id, updateUserDto);
  }

  /**
   * Blocks a user, preventing them from logging into the system.
   * Only accessible by administrators.
   */
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.UPDATE_USER)
  @Patch(':id/block')
  @ApiOperation({ summary: 'Block user (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'User blocked successfully',
    type: ResponseUserDto,
  })
  @ApiNotFoundResponse({ description: 'User not found' })
  @ApiBadRequestResponse({ description: 'Invalid UUID format' })
  async blockUser(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseUserDto> {
    return this.usersService.blockUser(id);
  }

  /**
   * Unblocks a user, allowing them to log into the system again.
   * Only accessible by administrators.
   */
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.UPDATE_USER)
  @Patch(':id/unblock')
  @ApiOperation({ summary: 'Unblock user (ADMIN only)' })
  @ApiResponse({
    status: 200,
    description: 'User unblocked successfully',
    type: ResponseUserDto,
  })
  @ApiNotFoundResponse({ description: 'User not found' })
  @ApiBadRequestResponse({ description: 'Invalid UUID format' })
  async unblockUser(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseUserDto> {
    return this.usersService.unblockUser(id);
  }

  /**
   * Deletes a user by their ID.
   * Only accessible by administrators.
   */
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.DELETE_USER)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete user (ADMIN only)' })
  @ApiResponse({ status: 204, description: 'User deleted successfully' })
  @ApiNotFoundResponse({ description: 'User not found' })
  @ApiBadRequestResponse({ description: 'Invalid UUID format' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.usersService.remove(id);
  }
}
