import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { UsersModule } from '../users/users.module';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { JwtStrategy } from './strategies/jwt.strategy';
import { TwoFactorAuthService } from './services/two-factor-auth.service';

@Module({
  imports: [
    UsersModule,
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET') || 'supersecret',
        signOptions: {
          expiresIn: configService.get<number>('JWT_EXPIRES_IN') || 3600,
        },
      }),
    }),
  ],
  providers: [AuthService, JwtStrategy, TwoFactorAuthService],
  controllers: [AuthController],
  exports: [AuthService],
})
export class AuthModule {}
