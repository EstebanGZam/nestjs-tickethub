import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';
import { UserRole } from '../../users/entities/user-role.entity';
import { RolePermission } from './role-permission.entity';

/**
 * Represents a role in the system, which can be assigned to users and linked to permissions.
 */
@Entity('roles')
export class Role {
  /**
   * Unique identifier for the role (UUID).
   */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * Name of the role. Must be unique.
   */
  @Column({ nullable: false, unique: true })
  name: string;

  /**
   * Optional description of the role's purpose or scope.
   */
  @Column({ nullable: true })
  description: string;

  /**
   * List of user-role relationships for this role.
   */
  @OneToMany(() => UserRole, (userRole) => userRole.role)
  userRoles: UserRole[];

  /**
   * List of role-permission relationships for this role.
   */
  @OneToMany(() => RolePermission, (rolePermission) => rolePermission.role)
  rolePermissions: RolePermission[];
}
