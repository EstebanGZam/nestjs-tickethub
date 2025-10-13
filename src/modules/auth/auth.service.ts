import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';
import { RegisterDto } from './dtos/register.dto';
import { ResponseUserDto } from '../users/dtos/response-user.dto';
import { User } from '../users/entities/user.entity';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
  ) {}

  async validateUser(
    email: string,
    password: string,
  ): Promise<Omit<User, 'passwordHash'> | null> {
    const user = await this.usersService.findUserWithPasswordByEmail(email);
    if (!user) return null;
    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) return null;
    const result = { ...user };
    delete (result as Partial<User>).passwordHash;
    return result;
  }

  async register(registerDto: RegisterDto): Promise<ResponseUserDto> {
    return this.usersService.create(registerDto);
  }

  async login(
    user: User,
  ): Promise<{ access_token: string; refresh_token: string }> {
    const payload = {
      sub: user.id,
      email: user.email,
      roles: (user.userRoles || []).map((ur) => ur.role.name),
    };
    const accessToken = this.jwtService.sign(payload, {
      expiresIn: '15m',
    });
    const refreshToken = this.jwtService.sign(
      { sub: user.id, email: user.email },
      { expiresIn: '7d' },
    );
    const refreshTokenHash = await bcrypt.hash(refreshToken, 12);
    await this.usersService.updateRefreshToken(user.id, refreshTokenHash);
    return {
      access_token: accessToken,
      refresh_token: refreshToken,
    };
  }

  async getUserByEmail(email: string): Promise<User | null> {
    return this.usersService.findUserWithPasswordByEmail(email);
  }

  async removeRefreshToken(userId: string): Promise<void> {
    await this.usersService.updateRefreshToken(userId, null);
  }
}
