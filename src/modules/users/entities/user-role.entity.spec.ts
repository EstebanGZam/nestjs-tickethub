import { UserRole } from './user-role.entity';
import { User } from './user.entity';
import { Role } from '../../roles/entities/role.entity';

describe('UserRoleEntity', () => {
  it('should create an instance of UserRole', () => {
    const userRole = new UserRole();
    expect(userRole).toBeDefined();
  });

  it('should assign properties correctly', () => {
    const userRole = new UserRole();
    userRole.id = 'user-role-uuid';
    userRole.userId = 'user-uuid';
    userRole.roleId = 'role-uuid';
    userRole.user = new User();
    userRole.role = new Role();

    expect(userRole.id).toBe('user-role-uuid');
    expect(userRole.userId).toBe('user-uuid');
    expect(userRole.roleId).toBe('role-uuid');
    expect(userRole.user).toBeInstanceOf(User);
    expect(userRole.role).toBeInstanceOf(Role);
  });
});
