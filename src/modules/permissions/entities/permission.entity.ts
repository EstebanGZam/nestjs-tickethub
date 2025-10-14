import { RolePermission } from 'src/modules/roles/entities/role-permission.entity';
import { Column, Entity, OneToMany, PrimaryGeneratedColumn } from 'typeorm';

/**
 * Represents a permission in the system, which can be linked to roles.
 */
@Entity('permissions')
export class Permission {
  /**
   * Unique identifier for the permission (UUID).
   */
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /**
   * Name of the permission. Must be unique.
   */
  @Column({ nullable: false, unique: true })
  name: string;

  /**
   * Optional description of the permission's purpose or scope.
   */
  @Column({ nullable: true })
  description: string;

  /**
   * List of role-permission relationships for this permission.
   */
  @OneToMany(
    () => RolePermission,
    (rolePermission) => rolePermission.permission,
  )
  rolePermissions: RolePermission[];
}
