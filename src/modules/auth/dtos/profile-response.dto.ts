import { Exclude, Expose, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { ProfileRoleDto } from './profile-role.dto';

/**
 * DTO for the GET /me response. Contains the fully hydrated user.
 */
@Exclude()
export class ProfileResponseDto {
  @ApiProperty({ example: 'd1e2f3a4-5678-4e9f-8a2b-1234567890ef' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'John' })
  @Expose()
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @Expose()
  lastName: string;

  @ApiProperty({ example: 'john.doe@example.com' })
  @Expose()
  email: string;

  @ApiProperty({ example: false })
  @Expose()
  twoFactorEnabled?: boolean;

  @ApiProperty({ type: [ProfileRoleDto] })
  @Expose()
  @Type(() => ProfileRoleDto)
  roles: ProfileRoleDto[];
}
