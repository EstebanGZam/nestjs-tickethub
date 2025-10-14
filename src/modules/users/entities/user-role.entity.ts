import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { User } from './user.entity';
import { Role } from '../../roles/entities/role.entity';

/**
 * Represents the relationship between a user and a role.
 * Each instance links a user to a specific role.
 * The combination of userId and roleId is unique.
 */
@Entity('user_roles')
@Index(['userId', 'roleId'], { unique: true })
export class UserRole {
  /**
   * Unique identifier for the user-role relationship (UUID).
   */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * The ID of the user in this relationship.
   */
  @Column({ name: 'user_id', nullable: false })
  userId: string;

  /**
   * The ID of the role in this relationship.
   */
  @Column({ name: 'role_id', nullable: false })
  roleId: string;

  /**
   * The user entity associated with this relationship.
   */
  @ManyToOne(() => User, (user) => user.userRoles)
  @JoinColumn({ name: 'user_id' })
  user: User;

  /**
   * The role entity associated with this relationship.
   */
  @ManyToOne(() => Role, (role) => role.userRoles)
  @JoinColumn({ name: 'role_id' })
  role: Role;
}
