import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Role } from './role.entity';
import { Permission } from 'src/modules/permissions/entities/permission.entity';

/**
 * Represents the relationship between a role and a permission.
 * Each instance links a role to a specific permission.
 * The combination of roleId and permissionId is unique.
 */
@Entity('role_permissions')
@Index(['roleId', 'permissionId'], { unique: true })
export class RolePermission {
  /**
   * Unique identifier for the role-permission relationship (UUID).
   */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * The ID of the role in this relationship.
   */
  @Column({ name: 'role_id', nullable: false })
  roleId: string;

  /**
   * The ID of the permission in this relationship.
   */
  @Column({ name: 'permission_id', nullable: false })
  permissionId: string;

  /**
   * The role entity associated with this relationship.
   */
  @ManyToOne(() => Role, (role) => role.rolePermissions)
  @JoinColumn({ name: 'role_id' })
  role: Role;

  /**
   * The permission entity associated with this relationship.
   */
  @ManyToOne(() => Permission, (permission) => permission.rolePermissions)
  @JoinColumn({ name: 'permission_id' })
  permission: Permission;
}
