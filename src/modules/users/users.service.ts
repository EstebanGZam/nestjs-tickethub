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

  async findAll(): Promise<ResponseUserDto[]> {
    const users = await this.userRepo.find({
      relations: ['userRoles', 'userRoles.role'],
      order: { createdAt: 'DESC' },
    });
    return UserMapper.toResponseDtoList(users);
  }

  async findOne(id: string): Promise<ResponseUserDto> {
    const user = await this.findEntityById(id);
    return UserMapper.toResponseDto(user);
  }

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

  async updateRefreshToken(
    userId: string,
    refreshTokenHash: string | null,
  ): Promise<void> {
    await this.userRepo.update(userId, {
      refreshTokenHash: refreshTokenHash === null ? null : refreshTokenHash,
    });
  }

  async updateTwoFactorSecret(userId: string, secret: string): Promise<void> {
    await this.userRepo.update(userId, { twoFactorSecret: secret });
  }

  async updateBackupCodes(userId: string, backupCodes: string): Promise<void> {
    await this.userRepo.update(userId, { twoFactorBackupCodes: backupCodes });
  }

  async enableTwoFactor(userId: string): Promise<void> {
    await this.userRepo.update(userId, { twoFactorEnabled: true });
  }

  async disableTwoFactor(userId: string): Promise<void> {
    await this.userRepo.update(userId, {
      twoFactorEnabled: false,
      twoFactorSecret: null,
      twoFactorBackupCodes: null,
    });
  }

  async remove(id: string): Promise<void> {
    const user = await this.findEntityById(id);
    await this.userRoleRepo.delete({ userId: id });
    await this.userRepo.remove(user);
  }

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

  async findUserEntityById(id: string): Promise<User> {
    return this.findEntityById(id);
  }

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

  private async validateEmailNotExists(email: string): Promise<void> {
    const existingUser = await this.userRepo.findOne({
      where: { email },
      select: ['id'],
    });

    if (existingUser) {
      throw new ConflictException('Email already in use');
    }
  }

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

  private async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 12);
  }
}
