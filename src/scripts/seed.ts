#!/usr/bin/env ts-node

/**
 * Database Seeding Script
 *
 * This script runs the database seeder independently from the main application.
 *
 * Usage:
 * npm run seed        - Run the seeder
 */

import { NestFactory } from '@nestjs/core';
import { Logger } from '@nestjs/common';
import { AppModule } from '../app.module';
import { SeedService } from '../modules/seed/seed.service';
import { DataSource } from 'typeorm';

async function bootstrap() {
  const logger = new Logger('SeedScript');

  try {
    logger.log('🌱 Starting database seeding...');

    // Create NestJS application context (without HTTP server)
    const app = await NestFactory.createApplicationContext(AppModule, {
      logger: ['error', 'warn', 'log'],
    });

    // Synchronize the database schema before seeding
    const dataSource = app.get(DataSource);
    logger.log('Synchronizing database schema (dropping existing tables)...');
    await dataSource.synchronize(true);
    logger.log('Database schema is ready.');

    // Get SeedService instance
    const seedService = app.get(SeedService);

    // Run the seeder
    const result = await seedService.seed();

    // Log results
    logger.log('✅ Seeding completed successfully!');
    logger.log('📊 Summary:');
    console.log(JSON.stringify(result.summary, null, 2));

    // Close the application
    await app.close();
    process.exit(0);
  } catch (error) {
    logger.error('❌ Seeding failed:', error);
    process.exit(1);
  }
}

void bootstrap();
