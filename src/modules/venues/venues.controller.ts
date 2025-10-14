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
import { VenuesService } from './venues.service';
import { CreateVenueDto } from './dtos/create-venue.dto';
import { UpdateVenueDto } from './dtos/update-venue.dto';
import { ResponseVenueDto } from './dtos/response-venue.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PermissionsGuard } from '../auth/guards/permissions.guard';
import { RequirePermission } from '../auth/decorators/permissions.decorator';
import { PermissionEnum } from '../auth/enums/permissions.enum';

@ApiTags('Venues')
@ApiBearerAuth()
@Controller('venues')
export class VenuesController {
  constructor(private readonly venuesService: VenuesService) {}

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.CREATE_VENUE)
  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new venue' })
  @ApiResponse({
    status: 201,
    description: 'Venue created successfully',
    type: ResponseVenueDto,
  })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'Venue name already in use' })
  async create(
    @Body() createVenueDto: CreateVenueDto,
  ): Promise<ResponseVenueDto> {
    return this.venuesService.create(createVenueDto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.VIEW_VENUES)
  @Get()
  @ApiOperation({ summary: 'Get all venues' })
  @ApiResponse({
    status: 200,
    description: 'Venues retrieved successfully',
    type: [ResponseVenueDto],
  })
  async findAll(): Promise<ResponseVenueDto[]> {
    return this.venuesService.findAll();
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.VIEW_VENUES)
  @Get(':id')
  @ApiOperation({ summary: 'Get venue by ID' })
  @ApiResponse({
    status: 200,
    description: 'Venue found',
    type: ResponseVenueDto,
  })
  @ApiNotFoundResponse({ description: 'Venue not found' })
  @ApiBadRequestResponse({ description: 'Invalid UUID format' })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ResponseVenueDto> {
    return this.venuesService.findOne(id);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.UPDATE_VENUE)
  @Patch(':id')
  @ApiOperation({ summary: 'Update venue' })
  @ApiResponse({
    status: 200,
    description: 'Venue updated successfully',
    type: ResponseVenueDto,
  })
  @ApiNotFoundResponse({ description: 'Venue not found' })
  @ApiBadRequestResponse({ description: 'Invalid input data' })
  @ApiConflictResponse({ description: 'Venue name already in use' })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateVenueDto: UpdateVenueDto,
  ): Promise<ResponseVenueDto> {
    return this.venuesService.update(id, updateVenueDto);
  }

  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission(PermissionEnum.DELETE_VENUE)
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete venue' })
  @ApiResponse({ status: 204, description: 'Venue deleted successfully' })
  @ApiNotFoundResponse({ description: 'Venue not found' })
  @ApiBadRequestResponse({ description: 'Invalid UUID format' })
  async remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.venuesService.remove(id);
  }
}
