import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { UserRole } from './user-role.entity';
import { Purchase } from 'src/modules/purchases/entities/purchase.entity';
import { Event } from 'src/modules/events/entities/event.entity';

/**
 * Represents an application user, including authentication, 2FA, and relationships to roles, events, and purchases.
 * All fields are required unless otherwise specified.
 */
@Entity('users')
export class User {
  /**
   * Unique identifier for the user (UUID).
   */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * User's first name.
   */
  @Column({ name: 'first_name', nullable: false })
  firstName: string;

  /**
   * User's last name.
   */
  @Column({ name: 'last_name', nullable: false })
  lastName: string;

  /**
   * User's email address. Must be unique.
   */
  @Column({ nullable: false, unique: true })
  email: string;

  /**
   * Hashed password for authentication.
   */
  @Column({ name: 'password_hash', nullable: false })
  passwordHash: string;

  /**
   * Hashed refresh token for session management (nullable).
   */
  @Column({ name: 'refresh_token_hash', type: 'varchar', nullable: true })
  refreshTokenHash?: string | null;

  /**
   * Indicates if the user account is blocked.
   * Blocked users cannot log in to the system.
   */
  @Column({ name: 'is_blocked', default: false })
  isBlocked: boolean;

  /**
   * Indicates if two-factor authentication is enabled for the user.
   */
  @Column({ name: 'two_factor_enabled', default: false })
  twoFactorEnabled: boolean;

  /**
   * Secret key for two-factor authentication (nullable).
   */
  @Column({ name: 'two_factor_secret', type: 'varchar', nullable: true })
  twoFactorSecret?: string | null;

  /**
   * Backup codes for two-factor authentication (nullable, stored as text).
   */
  @Column({ name: 'two_factor_backup_codes', type: 'text', nullable: true })
  twoFactorBackupCodes?: string | null;

  /**
   * Timestamp when the user was created.
   */
  @CreateDateColumn({
    name: 'created_at',
    type: 'timestamp',
    default: () => 'CURRENT_TIMESTAMP',
  })
  createdAt: Date;

  /**
   * List of user-role relationships for this user.
   */
  @OneToMany(() => UserRole, (userRole) => userRole.user)
  userRoles: UserRole[];

  /**
   * Events organized by this user.
   */
  @OneToMany(() => Event, (event) => event.organizer)
  events: Event[];

  /**
   * Purchases made by this user.
   */
  @OneToMany(() => Purchase, (purchase) => purchase.user)
  purchases: Purchase[];
}
