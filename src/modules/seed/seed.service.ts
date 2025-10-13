import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/entities/user.entity';
import { UserRole } from '../users/entities/user-role.entity';
import { Role } from '../roles/entities/role.entity';
import { RolePermission } from '../roles/entities/role-permission.entity';
import { Permission } from '../permissions/entities/permission.entity';
import { Event } from '../events/entities/event.entity';
import { EventCategory } from '../event-categories/entities/event-category.entity';
import { Venue } from '../venues/entities/venue.entity';
import { TicketType } from '../events/entities/ticket-type.entity';
import * as bcrypt from 'bcrypt';

@Injectable()
export class SeedService {
  private readonly logger = new Logger(SeedService.name);

  constructor(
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
    await this.clearDatabase();

    // Seed in order (respecting foreign key dependencies)
    const permissions = await this.seedPermissions();
    const roles = await this.seedRoles(permissions);
    const users = await this.seedUsers(roles);
    const categories = await this.seedEventCategories();
    const venues = await this.seedVenues();
    const events = await this.seedEvents(categories, venues);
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
    await this.ticketTypeRepository.delete({});
    await this.eventRepository.delete({});
    await this.venueRepository.delete({});
    await this.eventCategoryRepository.delete({});
    await this.userRoleRepository.delete({});
    await this.userRepository.delete({});
    await this.rolePermissionRepository.delete({});
    await this.roleRepository.delete({});
    await this.permissionRepository.delete({});
  }

  private async seedPermissions(): Promise<Permission[]> {
    this.logger.log('Seeding permissions...');
    const permissionsData = [
      { name: 'create:events', description: 'Create events' },
      { name: 'read:events', description: 'Read events' },
      { name: 'update:events', description: 'Update events' },
      { name: 'delete:events', description: 'Delete events' },
      { name: 'create:users', description: 'Create users' },
      { name: 'read:users', description: 'Read users' },
      { name: 'update:users', description: 'Update users' },
      { name: 'delete:users', description: 'Delete users' },
      { name: 'manage:roles', description: 'Manage roles and permissions' },
    ];

    const permissions: Permission[] = [];
    for (const data of permissionsData) {
      const permission = this.permissionRepository.create(data);
      permissions.push(await this.permissionRepository.save(permission));
    }

    return permissions;
  }

  private async seedRoles(permissions: Permission[]): Promise<Role[]> {
    this.logger.log('Seeding roles...');

    // Create roles
    const adminRole = await this.roleRepository.save(
      this.roleRepository.create({
        name: 'admin',
        description: 'Administrator with full access',
      }),
    );

    const userRole = await this.roleRepository.save(
      this.roleRepository.create({
        name: 'user',
        description: 'Regular user',
      }),
    );

    const organizerRole = await this.roleRepository.save(
      this.roleRepository.create({
        name: 'organizer',
        description: 'Event organizer',
      }),
    );

    // Assign permissions to admin role (all permissions)
    for (const permission of permissions) {
      await this.rolePermissionRepository.save(
        this.rolePermissionRepository.create({
          roleId: adminRole.id,
          permissionId: permission.id,
        }),
      );
    }

    // Assign read permissions to user role
    for (const permission of permissions.filter((p) =>
      p.name.startsWith('read:'),
    )) {
      await this.rolePermissionRepository.save(
        this.rolePermissionRepository.create({
          roleId: userRole.id,
          permissionId: permission.id,
        }),
      );
    }

    // Assign event permissions to organizer role
    for (const permission of permissions.filter((p) =>
      p.name.includes('events'),
    )) {
      await this.rolePermissionRepository.save(
        this.rolePermissionRepository.create({
          roleId: organizerRole.id,
          permissionId: permission.id,
        }),
      );
    }

    return [adminRole, userRole, organizerRole];
  }

  private async seedUsers(roles: Role[]): Promise<User[]> {
    this.logger.log('Seeding users...');
    const adminRole = roles.find((r) => r.name === 'admin');
    const userRole = roles.find((r) => r.name === 'user');

    const hashedPassword = await bcrypt.hash('admin123', 10);

    // Create admin user
    const adminUser = await this.userRepository.save(
      this.userRepository.create({
        firstName: 'Admin',
        lastName: 'User',
        email: 'admin@tickethub.com',
        passwordHash: hashedPassword,
      }),
    );

    // Create regular user
    const regularUser = await this.userRepository.save(
      this.userRepository.create({
        firstName: 'John',
        lastName: 'Doe',
        email: 'user@tickethub.com',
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
        userId: regularUser.id,
        roleId: userRole!.id,
      }),
    );

    return [adminUser, regularUser];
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

    return categories;
  }

  private async seedVenues(): Promise<Venue[]> {
    this.logger.log('Seeding venues...');
    const venuesData = [
      {
        name: 'Movistar Arena',
        address: 'Av. Beauchef 1204',
        city: 'Santiago',
        maxCapacity: 15000,
      },
      {
        name: 'Estadio Nacional',
        address: 'Av. Grecia 2001',
        city: 'Santiago',
        maxCapacity: 48665,
      },
      {
        name: 'Teatro Municipal',
        address: 'Agustinas 794',
        city: 'Santiago',
        maxCapacity: 1500,
      },
      {
        name: 'Lollapalooza Chile',
        address: "Parque O'Higgins",
        city: 'Santiago',
        maxCapacity: 100000,
      },
    ];

    const venues: Venue[] = [];
    for (const data of venuesData) {
      const venue = this.venueRepository.create(data);
      venues.push(await this.venueRepository.save(venue));
    }

    return venues;
  }

  private async seedEvents(
    categories: EventCategory[],
    venues: Venue[],
  ): Promise<Event[]> {
    this.logger.log('Seeding events...');

    const concertCategory = categories.find((c) => c.name === 'Concierto');
    const sportsCategory = categories.find((c) => c.name === 'Deportes');
    const theaterCategory = categories.find((c) => c.name === 'Teatro');

    const movistarArena = venues.find((v) => v.name === 'Movistar Arena');
    const estadioNacional = venues.find((v) => v.name === 'Estadio Nacional');
    const teatroMunicipal = venues.find((v) => v.name === 'Teatro Municipal');

    const eventsData = [
      {
        title: 'Coldplay - Music of the Spheres Tour',
        description:
          'Coldplay regresa a Chile con su gira mundial Music of the Spheres',
        date: new Date('2025-11-15T20:00:00Z'),
        category: concertCategory!,
        venue: estadioNacional!,
      },
      {
        title: 'Chile vs Argentina - Eliminatorias',
        description: 'Partido crucial por las Eliminatorias Sudamericanas',
        date: new Date('2025-09-10T21:00:00Z'),
        category: sportsCategory!,
        venue: estadioNacional!,
      },
      {
        title: 'Bad Bunny - World Tour',
        description: 'Bad Bunny presenta su nuevo álbum en Chile',
        date: new Date('2025-10-20T21:00:00Z'),
        category: concertCategory!,
        venue: movistarArena!,
      },
      {
        title: 'El Lago de los Cisnes',
        description: 'Ballet clásico presentado por el Ballet Nacional',
        date: new Date('2025-08-05T19:00:00Z'),
        category: theaterCategory!,
        venue: teatroMunicipal!,
      },
    ];

    const events: Event[] = [];
    for (const data of eventsData) {
      const event = this.eventRepository.create(data);
      events.push(await this.eventRepository.save(event));
    }

    return events;
  }

  private async seedTicketTypes(events: Event[]): Promise<TicketType[]> {
    this.logger.log('Seeding ticket types...');

    const ticketTypes: TicketType[] = [];

    for (const event of events) {
      // Create different ticket types based on event venue capacity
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

    return ticketTypes;
  }
}
