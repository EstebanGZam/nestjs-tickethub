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
  ApiBearerAuth,
} from '@nestjs/swagger';
import { EventCategoriesService } from './event-categories.service';
import { CreateEventCategoryDto } from './dtos/create-event-category.dto';
import { UpdateEventCategoryDto } from './dtos/update-event-category.dto';
import { ResponseEventCategoryDto } from './dtos/response-event-category.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermission } from '../auth/decorators/permissions.decorator';
import { PermissionEnum } from '../auth/enums/permissions.enum';

@ApiTags('Event Categories')
@ApiBearerAuth()
@Controller('event-categories')
export class EventCategoriesController {
  constructor(
    private readonly eventCategoriesService: EventCategoriesService,
  ) {}

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.CREATE_EVENT_CATEGORY)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new event category' })
  @ApiResponse({
    status: 201,
    description: 'Event category created successfully',
    type: ResponseEventCategoryDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'Event category name already in use' })
  async create(
    @Body() createDto: CreateEventCategoryDto,
  ): Promise<ResponseEventCategoryDto> {
    return this.eventCategoriesService.create(createDto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.VIEW_EVENT_CATEGORIES)
  @Get()
  @ApiOperation({ summary: 'Get all event categories' })
  @ApiResponse({
    status: 200,
    description: 'Event categories retrieved successfully',
    type: [ResponseEventCategoryDto],
  })
  async findAll(): Promise<ResponseEventCategoryDto[]> {
    return this.eventCategoriesService.findAll();
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.VIEW_EVENT_CATEGORIES)
  @Get(':id')
  @ApiOperation({ summary: 'Get event category by ID' })
  @ApiResponse({
    status: 200,
    description: 'Event category found',
    type: ResponseEventCategoryDto,
  })
  @ApiNotFoundResponse({ description: 'Event category not found' })
  @ApiBadRequestResponse({ description: 'Invalid UUID format' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseEventCategoryDto> {
    return this.eventCategoriesService.findOne(id);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.UPDATE_EVENT_CATEGORY)
  @Patch(':id')
  @ApiOperation({ summary: 'Update event category' })
  @ApiResponse({
    status: 200,
    description: 'Event category updated successfully',
    type: ResponseEventCategoryDto,
  })
  @ApiNotFoundResponse({ description: 'Event category not found' })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'Event category name already in use' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateDto: UpdateEventCategoryDto,
  ): Promise<ResponseEventCategoryDto> {
    return this.eventCategoriesService.update(id, updateDto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.DELETE_EVENT_CATEGORY)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete event category' })
  @ApiResponse({
    status: 204,
    description: 'Event category deleted successfully',
  })
  @ApiNotFoundResponse({ description: 'Event category not found' })
  @ApiBadRequestResponse({ description: 'Invalid UUID format' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.eventCategoriesService.remove(id);
  }
}
