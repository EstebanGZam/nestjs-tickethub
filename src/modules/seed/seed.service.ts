import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../users/entities/user-role.entity';
import { Role } from '../roles/entities/role.entity';
import { RolePermission } from '../roles/entities/role-permission.entity';
import { Permission } from '../permissions/entities/permission.entity';
import { Event } from '../events/entities/event.entity';
import { EventCategory } from '../event-categories/entities/event-category.entity';
import { Venue } from '../venues/entities/venue.entity';
import { TicketType } from '../events/entities/ticket-type.entity';
import { PermissionEnum } from '../auth/enums/permissions.enum';
import { EventStatus } from '../events/enums/event-status.enum';
import * as bcrypt from 'bcrypt';

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    private readonly dataSource: DataSource,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    @InjectRepository(UserRole)
    private readonly userRoleRepository: Repository<UserRole>,
    @InjectRepository(Role)
    private readonly roleRepository: Repository<Role>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepository: Repository<RolePermission>,
    @InjectRepository(Permission)
    private readonly permissionRepository: Repository<Permission>,
    @InjectRepository(EventCategory)
    private readonly eventCategoryRepository: Repository<EventCategory>,
    @InjectRepository(Venue)
    private readonly venueRepository: Repository<Venue>,
    @InjectRepository(Event)
    private readonly eventRepository: Repository<Event>,
    @InjectRepository(TicketType)
    private readonly ticketTypeRepository: Repository<TicketType>,
  ) {}

  async seed(): Promise<{ message: string; summary: object }> {
    this.logger.log('Starting database seeding...');

    // Clear existing data (optional - comment out if you want to keep existing data)
    // await this.clearDatabase();

    // Seed in order (respecting foreign key dependencies)
    const permissions = await this.seedPermissions();
    const roles = await this.seedRoles(permissions);
    const users = await this.seedUsers(roles);
    const categories = await this.seedEventCategories();
    const venues = await this.seedVenues();
    const events = await this.seedEvents(categories, venues, users);
    await this.seedTicketTypes(events);

    const summary = {
      permissions: permissions.length,
      roles: roles.length,
      users: users.length,
      categories: categories.length,
      venues: venues.length,
      events: events.length,
      message: 'Database seeded successfully',
    };

    this.logger.log('Database seeding completed!');
    return { message: 'Database seeded successfully', summary };
  }

  private async clearDatabase(): Promise<void> {
    this.logger.log('Clearing existing data...');

    // Use raw SQL to truncate all tables with CASCADE
    // This handles foreign key constraints automatically
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();

    try {
      await queryRunner.startTransaction();

      // Truncate all tables in correct order (or use CASCADE)
      await queryRunner.query('TRUNCATE TABLE "tickets" CASCADE');
      await queryRunner.query('TRUNCATE TABLE "purchases" CASCADE');
      await queryRunner.query('TRUNCATE TABLE "ticket_types" CASCADE');
      await queryRunner.query('TRUNCATE TABLE "events" CASCADE');
      await queryRunner.query('TRUNCATE TABLE "venues" CASCADE');
      await queryRunner.query('TRUNCATE TABLE "event_categories" CASCADE');
      await queryRunner.query('TRUNCATE TABLE "user_roles" CASCADE');
      await queryRunner.query('TRUNCATE TABLE "role_permissions" CASCADE');
      await queryRunner.query('TRUNCATE TABLE "users" CASCADE');
      await queryRunner.query('TRUNCATE TABLE "roles" CASCADE');
      await queryRunner.query('TRUNCATE TABLE "permissions" CASCADE');

      await queryRunner.commitTransaction();
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private async seedPermissions(): Promise<Permission[]> {
    this.logger.log('Seeding permissions...');

    // Define all permissions from the enum
    const permissionsData = [
      // Event permissions
      {
        name: PermissionEnum.VIEW_EVENTS,
        description: 'View all public/approved events',
      },
      { name: PermissionEnum.CREATE_EVENT, description: 'Create new events' },
      { name: PermissionEnum.UPDATE_EVENT, description: 'Update events' },
      { name: PermissionEnum.DELETE_EVENT, description: 'Delete events' },
      {
        name: PermissionEnum.VIEW_PENDING_EVENTS,
        description: 'View pending events waiting for approval',
      },
      {
        name: PermissionEnum.APPROVE_EVENT,
        description: 'Approve or reject events',
      },
      {
        name: PermissionEnum.CHANGE_EVENT_STATUS,
        description: 'Change event status',
      },

      // Ticket type permissions
      {
        name: PermissionEnum.MANAGE_TICKET_TYPES,
        description: 'Manage ticket types for events',
      },

      // Ticket validation permissions
      {
        name: PermissionEnum.VALIDATE_TICKET,
        description: 'Validate tickets at event entrance',
      },
      {
        name: PermissionEnum.UPDATE_TICKET_STATUS,
        description: 'Update ticket status',
      },

      // Venue permissions
      { name: PermissionEnum.VIEW_VENUES, description: 'View venues' },
      { name: PermissionEnum.CREATE_VENUE, description: 'Create venues' },
      { name: PermissionEnum.UPDATE_VENUE, description: 'Update venues' },
      { name: PermissionEnum.DELETE_VENUE, description: 'Delete venues' },

      // Event category permissions
      {
        name: PermissionEnum.VIEW_EVENT_CATEGORIES,
        description: 'View event categories',
      },
      {
        name: PermissionEnum.CREATE_EVENT_CATEGORY,
        description: 'Create event categories',
      },
      {
        name: PermissionEnum.UPDATE_EVENT_CATEGORY,
        description: 'Update event categories',
      },
      {
        name: PermissionEnum.DELETE_EVENT_CATEGORY,
        description: 'Delete event categories',
      },

      // Purchase permissions
      {
        name: PermissionEnum.PURCHASE_TICKET,
        description: 'Purchase tickets',
      },
      {
        name: PermissionEnum.VIEW_PURCHASES,
        description: 'View own purchases',
      },
      {
        name: PermissionEnum.VIEW_ALL_PURCHASES,
        description: 'View all purchases in the system',
      },
      {
        name: PermissionEnum.CANCEL_PURCHASE,
        description: 'Cancel purchases',
      },

      // User management permissions
      { name: PermissionEnum.VIEW_USERS, description: 'View users' },
      { name: PermissionEnum.CREATE_USER, description: 'Create users' },
      { name: PermissionEnum.UPDATE_USER, description: 'Update users' },
      { name: PermissionEnum.DELETE_USER, description: 'Delete users' },
      {
        name: PermissionEnum.ASSIGN_ROLES,
        description: 'Assign roles to users',
      },

      // Role and permission management
      {
        name: PermissionEnum.MANAGE_ROLES,
        description: 'Manage roles',
      },
      {
        name: PermissionEnum.MANAGE_PERMISSIONS,
        description: 'Manage permissions',
      },
    ];

    const permissions: Permission[] = [];
    for (const data of permissionsData) {
      const permission = this.permissionRepository.create(data);
      permissions.push(await this.permissionRepository.save(permission));
    }

    this.logger.log(`Created ${permissions.length} permissions`);
    return permissions;
  }

  private async seedRoles(permissions: Permission[]): Promise<Role[]> {
    this.logger.log('Seeding roles...');

    // Create ADMIN role
    const adminRole = await this.roleRepository.save(
      this.roleRepository.create({
        name: 'ADMINISTRATOR',
        description: 'Administrator with full access to the system',
      }),
    );

    // Create ORGANIZER role
    const organizerRole = await this.roleRepository.save(
      this.roleRepository.create({
        name: 'ORGANIZER',
        description: 'Event organizer - can create and manage their own events',
      }),
    );

    // Create BUYER role
    const buyerRole = await this.roleRepository.save(
      this.roleRepository.create({
        name: 'BUYER',
        description: 'Buyer - can view events and purchase tickets',
      }),
    );

    // Create STAFF role
    const staffRole = await this.roleRepository.save(
      this.roleRepository.create({
        name: 'STAFF',
        description: 'Event staff - can validate tickets at event entrance',
      }),
    );

    // Assign ALL permissions to ADMIN
    this.logger.log('Assigning permissions to ADMINISTRATOR role...');
    for (const permission of permissions) {
      await this.rolePermissionRepository.save(
        this.rolePermissionRepository.create({
          roleId: adminRole.id,
          permissionId: permission.id,
        }),
      );
    }

    // Assign ORGANIZER permissions
    this.logger.log('Assigning permissions to ORGANIZER role...');
    const organizerPermissions = [
      PermissionEnum.VIEW_EVENTS,
      PermissionEnum.CREATE_EVENT,
      PermissionEnum.UPDATE_EVENT,
      PermissionEnum.DELETE_EVENT,
      PermissionEnum.CHANGE_EVENT_STATUS,
      PermissionEnum.MANAGE_TICKET_TYPES,
      PermissionEnum.VALIDATE_TICKET,
      PermissionEnum.VIEW_VENUES,
      PermissionEnum.VIEW_EVENT_CATEGORIES,
    ];

    for (const permName of organizerPermissions) {
      const permission = permissions.find(
        (p) => p.name === (permName as string),
      );
      if (permission) {
        await this.rolePermissionRepository.save(
          this.rolePermissionRepository.create({
            roleId: organizerRole.id,
            permissionId: permission.id,
          }),
        );
      }
    }

    // Assign BUYER permissions
    this.logger.log('Assigning permissions to BUYER role...');
    const buyerPermissions = [
      PermissionEnum.VIEW_EVENTS,
      PermissionEnum.PURCHASE_TICKET,
      PermissionEnum.VIEW_PURCHASES,
      PermissionEnum.VIEW_VENUES,
      PermissionEnum.VIEW_EVENT_CATEGORIES,
    ];

    for (const permName of buyerPermissions) {
      const permission = permissions.find(
        (p) => p.name === (permName as string),
      );
      if (permission) {
        await this.rolePermissionRepository.save(
          this.rolePermissionRepository.create({
            roleId: buyerRole.id,
            permissionId: permission.id,
          }),
        );
      }
    }

    // Assign STAFF permissions
    this.logger.log('Assigning permissions to STAFF role...');
    const staffPermissions = [
      PermissionEnum.VIEW_EVENTS,
      PermissionEnum.VALIDATE_TICKET,
    ];

    for (const permName of staffPermissions) {
      const permission = permissions.find(
        (p) => p.name === (permName as string),
      );
      if (permission) {
        await this.rolePermissionRepository.save(
          this.rolePermissionRepository.create({
            roleId: staffRole.id,
            permissionId: permission.id,
          }),
        );
      }
    }

    this.logger.log('Created 4 roles with permissions');
    return [adminRole, organizerRole, buyerRole, staffRole];
  }

  private async seedUsers(roles: Role[]): Promise<User[]> {
    this.logger.log('Seeding users...');

    const adminRole = roles.find((r) => r.name === 'ADMINISTRATOR');
    const organizerRole = roles.find((r) => r.name === 'ORGANIZER');
    const buyerRole = roles.find((r) => r.name === 'BUYER');
    const staffRole = roles.find((r) => r.name === 'STAFF');

    const hashedPassword = await bcrypt.hash('Password123!', 12);

    // Create ADMIN user
    const adminUser = await this.userRepository.save(
      this.userRepository.create({
        firstName: 'Admin',
        lastName: 'System',
        email: 'admin@tickethub.com',
        passwordHash: hashedPassword,
      }),
    );

    // Create ORGANIZER users
    const organizer1 = await this.userRepository.save(
      this.userRepository.create({
        firstName: 'Carlos',
        lastName: 'Organizer',
        email: 'organizer@tickethub.com',
        passwordHash: hashedPassword,
      }),
    );

    const organizer2 = await this.userRepository.save(
      this.userRepository.create({
        firstName: 'Maria',
        lastName: 'Events',
        email: 'maria.events@tickethub.com',
        passwordHash: hashedPassword,
      }),
    );

    // Create BUYER users
    const buyer1 = await this.userRepository.save(
      this.userRepository.create({
        firstName: 'Juan',
        lastName: 'Perez',
        email: 'buyer@tickethub.com',
        passwordHash: hashedPassword,
      }),
    );

    const buyer2 = await this.userRepository.save(
      this.userRepository.create({
        firstName: 'Ana',
        lastName: 'Garcia',
        email: 'ana.garcia@tickethub.com',
        passwordHash: hashedPassword,
      }),
    );

    // Create STAFF user
    const staff1 = await this.userRepository.save(
      this.userRepository.create({
        firstName: 'Pedro',
        lastName: 'Validator',
        email: 'staff@tickethub.com',
        passwordHash: hashedPassword,
      }),
    );

    // Assign roles to users
    await this.userRoleRepository.save(
      this.userRoleRepository.create({
        userId: adminUser.id,
        roleId: adminRole!.id,
      }),
    );

    await this.userRoleRepository.save(
      this.userRoleRepository.create({
        userId: organizer1.id,
        roleId: organizerRole!.id,
      }),
    );

    await this.userRoleRepository.save(
      this.userRoleRepository.create({
        userId: organizer2.id,
        roleId: organizerRole!.id,
      }),
    );

    await this.userRoleRepository.save(
      this.userRoleRepository.create({
        userId: buyer1.id,
        roleId: buyerRole!.id,
      }),
    );

    await this.userRoleRepository.save(
      this.userRoleRepository.create({
        userId: buyer2.id,
        roleId: buyerRole!.id,
      }),
    );

    await this.userRoleRepository.save(
      this.userRoleRepository.create({
        userId: staff1.id,
        roleId: staffRole!.id,
      }),
    );

    this.logger.log(
      'Created 6 users (1 admin, 2 organizers, 2 buyers, 1 staff)',
    );
    return [adminUser, organizer1, organizer2, buyer1, buyer2, staff1];
  }

  private async seedEventCategories(): Promise<EventCategory[]> {
    this.logger.log('Seeding event categories...');
    const categoriesData = [
      { name: 'Concierto', description: 'Eventos musicales y shows en vivo' },
      { name: 'Deportes', description: 'Eventos deportivos' },
      { name: 'Teatro', description: 'Obras de teatro y performances' },
      { name: 'Comedia', description: 'Shows de comedia stand-up' },
      {
        name: 'Conferencia',
        description: 'Conferencias y eventos corporativos',
      },
    ];

    const categories: EventCategory[] = [];
    for (const data of categoriesData) {
      const category = this.eventCategoryRepository.create(data);
      categories.push(await this.eventCategoryRepository.save(category));
    }

    this.logger.log(`Created ${categories.length} event categories`);
    return categories;
  }

  private async seedVenues(): Promise<Venue[]> {
    this.logger.log('Seeding venues...');
    const venuesData = [
      {
        name: 'Movistar Arena',
        address: 'Carrera 45 #12-34',
        city: 'Cali',
        maxCapacity: 15000,
      },
      {
        name: 'Estadio Deportivo',
        address: 'Calle 10 #5-20',
        city: 'Cali',
        maxCapacity: 48000,
      },
      {
        name: 'Teatro Municipal',
        address: 'Carrera 5 #6-64',
        city: 'Cali',
        maxCapacity: 1500,
      },
      {
        name: 'Centro de Convenciones',
        address: 'Avenida Colombia #2-72',
        city: 'Cali',
        maxCapacity: 5000,
      },
    ];

    const venues: Venue[] = [];
    for (const data of venuesData) {
      const venue = this.venueRepository.create(data);
      venues.push(await this.venueRepository.save(venue));
    }

    this.logger.log(`Created ${venues.length} venues`);
    return venues;
  }

  private async seedEvents(
    categories: EventCategory[],
    venues: Venue[],
    users: User[],
  ): Promise<Event[]> {
    this.logger.log('Seeding events...');

    const organizer1 = users.find((u) => u.email === 'organizer@tickethub.com');
    const organizer2 = users.find(
      (u) => u.email === 'maria.events@tickethub.com',
    );

    const concertCategory = categories.find((c) => c.name === 'Concierto');
    const sportsCategory = categories.find((c) => c.name === 'Deportes');
    const theaterCategory = categories.find((c) => c.name === 'Teatro');

    const movistarArena = venues.find((v) => v.name === 'Movistar Arena');
    const estadio = venues.find((v) => v.name === 'Estadio Deportivo');
    const teatro = venues.find((v) => v.name === 'Teatro Municipal');

    const eventsData = [
      {
        title: 'Concierto de Salsa - Grupo Niche',
        description: 'El Grupo Niche regresa a Cali con su mejor repertorio',
        date: new Date('2025-12-15T20:00:00Z'),
        category: concertCategory!,
        venue: movistarArena!,
        organizer: organizer1!,
        organizerId: organizer1!.id,
        status: EventStatus.ACTIVE, // Active event (buyers can see and purchase)
      },
      {
        title: 'America vs Deportivo Cali - Clásico Vallecaucano',
        description: 'El clásico más importante del Valle del Cauca',
        date: new Date('2025-11-10T19:00:00Z'),
        category: sportsCategory!,
        venue: estadio!,
        organizer: organizer2!,
        organizerId: organizer2!.id,
        status: EventStatus.ACTIVE, // Active event
      },
      {
        title: 'Festival de Jazz',
        description: 'Los mejores exponentes del jazz latinoamericano',
        date: new Date('2025-10-20T21:00:00Z'),
        category: concertCategory!,
        venue: movistarArena!,
        organizer: organizer1!,
        organizerId: organizer1!.id,
        status: EventStatus.ACTIVE, // Active (buyers can purchase)
      },
      {
        title: 'Hamlet - Obra de Teatro',
        description: 'La clásica obra de Shakespeare',
        date: new Date('2025-09-05T19:00:00Z'),
        category: theaterCategory!,
        venue: teatro!,
        organizer: organizer2!,
        organizerId: organizer2!.id,
        status: EventStatus.DRAFT, // Draft (only organizer and admin can see)
      },
    ];

    const events: Event[] = [];
    for (const data of eventsData) {
      const event = this.eventRepository.create(data);
      events.push(await this.eventRepository.save(event));
    }

    this.logger.log(`Created ${events.length} events`);
    return events;
  }

  private async seedTicketTypes(events: Event[]): Promise<TicketType[]> {
    this.logger.log('Seeding ticket types...');

    const ticketTypes: TicketType[] = [];

    // Only create ticket types for events that are not DRAFT
    const activeEvents = events.filter((e) => e.status !== EventStatus.DRAFT);

    for (const event of activeEvents) {
      const ticketTypesData = [
        {
          name: 'General',
          description: 'Entrada general',
          price: 50000,
          quantity: 1000,
          event,
        },
        {
          name: 'VIP',
          description: 'Acceso VIP con beneficios exclusivos',
          price: 150000,
          quantity: 200,
          event,
        },
        {
          name: 'Preferente',
          description: 'Asientos preferentes',
          price: 80000,
          quantity: 500,
          event,
        },
      ];

      for (const data of ticketTypesData) {
        const ticketType = this.ticketTypeRepository.create(data);
        ticketTypes.push(await this.ticketTypeRepository.save(ticketType));
      }
    }

    this.logger.log(`Created ${ticketTypes.length} ticket types`);
    return ticketTypes;
  }
}
