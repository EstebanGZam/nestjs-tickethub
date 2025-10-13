import { Controller, Post } from '@nestjs/common';
import { ApiOperation, ApiTags, ApiResponse } from '@nestjs/swagger';
import { SeedService } from './seed.service';

@ApiTags('seed')
@Controller('seed')
export class SeedController {
  constructor(private readonly seedService: SeedService) {}

  @Post()
  @ApiOperation({
    summary: 'Seed database with initial data',
    description:
      'Populates the database with initial data including admin user, categories, venues, events, and ticket types. WARNING: This will clear existing data.',
  })
  @ApiResponse({
    status: 201,
    description: 'Database seeded successfully',
    schema: {
      example: {
        message: 'Database seeded successfully',
        summary: {
          permissions: 9,
          roles: 3,
          users: 2,
          categories: 5,
          venues: 4,
          events: 4,
        },
      },
    },
  })
  async seed(): Promise<{ message: string; summary: object }> {
    return this.seedService.seed();
  }
}
