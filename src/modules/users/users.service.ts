import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import { Role } from '../roles/entities/role.entity';
import { UserRole } from './entities/user-role.entity';
import { CreateUserDto } from './dtos/create-user.dto';
import { UpdateUserDto } from './dtos/update-user.dto';
import { ResponseUserDto } from './dtos/response-user.dto';
import { UserMapper } from './mappers/user.mapper';

/**
 * Service responsible for user management operations including CRUD operations,
 * authentication, and two-factor authentication (2FA) management.
 */
@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(UserRole)
    private readonly userRoleRepo: Repository<UserRole>,
  ) {}

  /**
   * Creates a new user with the provided data and assigns roles.
   * @param createUserDto - User creation data including email, password, and role assignments
   * @returns Promise<ResponseUserDto> - Created user data without sensitive information
   * @throws ConflictException - If email already exists
   * @throws BadRequestException - If provided roles don't exist
   */
  async create(createUserDto: CreateUserDto): Promise<ResponseUserDto> {
    await this.validateEmailNotExists(createUserDto.email);
    const roles = await this.validateRoles(createUserDto.roleIds);
    const hashedPassword = await this.hashPassword(createUserDto.password);

    const user = UserMapper.toEntity(createUserDto, hashedPassword);
    const savedUser = await this.userRepo.save(user);

    if (roles.length > 0) {
      const userRoles = roles.map((role) =>
        this.userRoleRepo.create({
          userId: savedUser.id,
          roleId: role.id,
        }),
      );
      await this.userRoleRepo.save(userRoles);
    }

    const userWithRoles = await this.findEntityById(savedUser.id);
    return UserMapper.toResponseDto(userWithRoles);
  }

  /**
   * Retrieves all users with their assigned roles, ordered by creation date.
   * @returns Promise<ResponseUserDto[]> - List of all users without sensitive information
   */
  async findAll(): Promise<ResponseUserDto[]> {
    const users = await this.userRepo.find({
      relations: ['userRoles', 'userRoles.role'],
      order: { createdAt: 'DESC' },
    });
    return UserMapper.toResponseDtoList(users);
  }

  /**
   * Finds a user by their unique identifier.
   * @param id - User unique identifier (UUID)
   * @returns Promise<ResponseUserDto> - User data without sensitive information
   * @throws NotFoundException - If user with provided ID doesn't exist
   */
  async findOne(id: string): Promise<ResponseUserDto> {
    const user = await this.findEntityById(id);
    return UserMapper.toResponseDto(user);
  }

  /**
   * Finds a user by their email address.
   * @param email - User email address
   * @returns Promise<ResponseUserDto> - User data without sensitive information
   * @throws NotFoundException - If user with provided email doesn't exist
   */
  async findByEmail(email: string): Promise<ResponseUserDto> {
    const user = await this.userRepo.findOne({
      where: { email },
      relations: ['userRoles', 'userRoles.role'],
    });

    if (!user) {
      throw new NotFoundException(`User with email ${email} not found`);
    }

    return UserMapper.toResponseDto(user);
  }

  /**
   * Updates an existing user with provided data and role assignments.
   * @param id - User unique identifier
   * @param updateUserDto - Partial user data to update
   * @returns Promise<ResponseUserDto> - Updated user data without sensitive information
   * @throws NotFoundException - If user doesn't exist
   * @throws ConflictException - If new email already exists
   * @throws BadRequestException - If provided roles don't exist
   */
  async update(
    id: string,
    updateUserDto: UpdateUserDto,
  ): Promise<ResponseUserDto> {
    const user = await this.findEntityById(id);

    if (updateUserDto.email && updateUserDto.email !== user.email) {
      await this.validateEmailNotExists(updateUserDto.email);
    }

    const roles = await this.validateRoles(updateUserDto.roleIds);
    let hashedPassword: string | undefined;

    if (updateUserDto.password) {
      hashedPassword = await this.hashPassword(updateUserDto.password);
    }

    UserMapper.updateEntity(user, updateUserDto, hashedPassword);
    await this.userRepo.save(user);

    if (updateUserDto.roleIds !== undefined) {
      await this.userRoleRepo.delete({ userId: id });

      if (roles.length > 0) {
        const userRoles = roles.map((role) =>
          this.userRoleRepo.create({
            userId: id,
            roleId: role.id,
          }),
        );
        await this.userRoleRepo.save(userRoles);
      }
    }

    const updatedUser = await this.findEntityById(id);
    return UserMapper.toResponseDto(updatedUser);
  }

  /**
   * Updates the user's refresh token hash for JWT authentication.
   * @param userId - User unique identifier
   * @param refreshTokenHash - Hashed refresh token or null to clear it
   */
  async updateRefreshToken(
    userId: string,
    refreshTokenHash: string | null,
  ): Promise<void> {
    await this.userRepo.update(userId, {
      refreshTokenHash: refreshTokenHash === null ? null : refreshTokenHash,
    });
  }

  /**
   * Updates the user's 2FA secret for TOTP authentication.
   * @param userId - User unique identifier
   * @param secret - Base32 encoded secret for TOTP generation
   */
  async updateTwoFactorSecret(userId: string, secret: string): Promise<void> {
    await this.userRepo.update(userId, { twoFactorSecret: secret });
  }

  /**
   * Updates the user's encrypted backup codes for 2FA recovery.
   * @param userId - User unique identifier
   * @param backupCodes - Encrypted backup codes string
   */
  async updateBackupCodes(userId: string, backupCodes: string): Promise<void> {
    await this.userRepo.update(userId, { twoFactorBackupCodes: backupCodes });
  }

  /**
   * Enables two-factor authentication for the user.
   * @param userId - User unique identifier
   */
  async enableTwoFactor(userId: string): Promise<void> {
    await this.userRepo.update(userId, { twoFactorEnabled: true });
  }

  /**
   * Disables two-factor authentication and cleans up 2FA data.
   * @param userId - User unique identifier
   */
  async disableTwoFactor(userId: string): Promise<void> {
    await this.userRepo.update(userId, {
      twoFactorEnabled: false,
      twoFactorSecret: null,
      twoFactorBackupCodes: null,
    });
  }

  /**
   * Blocks a user, preventing them from logging into the system.
   * @param id - User unique identifier
   * @throws NotFoundException - If user doesn't exist
   */
  async blockUser(id: string): Promise<ResponseUserDto> {
    const user = await this.findEntityById(id);
    user.isBlocked = true;
    await this.userRepo.save(user);
    return UserMapper.toResponseDto(user);
  }

  /**
   * Unblocks a user, allowing them to log into the system again.
   * @param id - User unique identifier
   * @throws NotFoundException - If user doesn't exist
   */
  async unblockUser(id: string): Promise<ResponseUserDto> {
    const user = await this.findEntityById(id);
    user.isBlocked = false;
    await this.userRepo.save(user);
    return UserMapper.toResponseDto(user);
  }

  /**
   * Permanently removes a user and all associated role assignments.
   * @param id - User unique identifier
   * @throws NotFoundException - If user doesn't exist
   */
  async remove(id: string): Promise<void> {
    const user = await this.findEntityById(id);
    await this.userRoleRepo.delete({ userId: id });
    await this.userRepo.remove(user);
  }

  /**
   * Validates a user's password against the stored hash.
   * @param email - User email address
   * @param password - Plain text password to validate
   * @returns Promise<boolean> - True if password is correct, false otherwise
   */
  async validatePassword(email: string, password: string): Promise<boolean> {
    const user = await this.userRepo.findOne({
      where: { email },
      select: ['id', 'email', 'passwordHash'],
    });

    if (!user) {
      return false;
    }

    return bcrypt.compare(password, user.passwordHash);
  }

  /**
   * Finds a user entity with full role and permission relationships by email.
   * Used internally for authentication purposes.
   * @param email - User email address
   * @returns Promise<User | null> - Complete user entity or null if not found
   */
  async findUserWithPasswordByEmail(email: string): Promise<User | null> {
    return this.userRepo.findOne({
      where: { email },
      relations: [
        'userRoles',
        'userRoles.role',
        'userRoles.role.rolePermissions',
        'userRoles.role.rolePermissions.permission',
      ],
    });
  }

  /**
   * NUEVO MÉTODO
   * Finds a user entity with full role and permission relationships by ID.
   * Used for getting the full user profile.
   * @param id - User unique identifier
   * @returns Promise<User | null> - Complete user entity or null if not found
   */
  async findUserWithAllRelationsById(id: string): Promise<User | null> {
    return this.userRepo.findOne({
      where: { id },
      relations: [
        'userRoles',
        'userRoles.role',
        'userRoles.role.rolePermissions',
        'userRoles.role.rolePermissions.permission',
      ],
    });
  }

  /**
   * Finds a complete user entity by ID for internal service use.
   * @param id - User unique identifier
   * @returns Promise<User> - Complete user entity
   * @throws NotFoundException - If user doesn't exist
   */
  async findUserEntityById(id: string): Promise<User> {
    return this.findEntityById(id);
  }

  /**
   * Finds a user with only 2FA-related fields for security purposes.
   * This method ensures sensitive data like password hash is not exposed during 2FA operations.
   * @param id - User unique identifier
   * @returns Promise<UserFor2FA> - User with only 2FA fields
   * @throws NotFoundException - If user doesn't exist
   */
  async findUserFor2FA(
    id: string,
  ): Promise<
    Pick<
      User,
      | 'id'
      | 'email'
      | 'twoFactorEnabled'
      | 'twoFactorSecret'
      | 'twoFactorBackupCodes'
    >
  > {
    const user = await this.userRepo.findOne({
      where: { id },
      select: [
        'id',
        'email',
        'twoFactorEnabled',
        'twoFactorSecret',
        'twoFactorBackupCodes',
      ],
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return user;
  }

  /**
   * Internal method to find a user entity by ID with role relationships.
   * @private
   * @param id - User unique identifier
   * @returns Promise<User> - Complete user entity with roles
   * @throws NotFoundException - If user doesn't exist
   */
  private async findEntityById(id: string): Promise<User> {
    const user = await this.userRepo.findOne({
      where: { id },
      relations: ['userRoles', 'userRoles.role'],
    });

    if (!user) {
      throw new NotFoundException(`User with ID ${id} not found`);
    }

    return user;
  }

  /**
   * Validates that an email address is not already in use.
   * @private
   * @param email - Email address to validate
   * @throws ConflictException - If email already exists
   */
  private async validateEmailNotExists(email: string): Promise<void> {
    const existingUser = await this.userRepo.findOne({
      where: { email },
      select: ['id'],
    });

    if (existingUser) {
      throw new ConflictException('Email already in use');
    }
  }

  /**
   * Validates that all provided role IDs exist in the database.
   * @private
   * @param roleIds - Optional array of role IDs to validate
   * @returns Promise<Role[]> - Array of validated role entities
   * @throws BadRequestException - If any role ID doesn't exist
   */
  private async validateRoles(roleIds?: string[]): Promise<Role[]> {
    if (!roleIds || roleIds.length === 0) {
      return [];
    }

    const roles = await this.roleRepo.find({
      where: { id: In(roleIds) },
    });

    if (roles.length !== roleIds.length) {
      const foundIds = roles.map((role) => role.id);
      const missingIds = roleIds.filter((id) => !foundIds.includes(id));
      throw new BadRequestException(
        `The following roles do not exist: ${missingIds.join(', ')}`,
      );
    }

    return roles;
  }

  /**
   * Hashes a plain text password using bcrypt with salt rounds of 12.
   * @private
   * @param password - Plain text password to hash
   * @returns Promise<string> - Hashed password
   */
  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
  }
}
