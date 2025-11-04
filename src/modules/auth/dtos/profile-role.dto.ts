import { Exclude, Expose, Type } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';
import { ProfilePermissionDto } from './profile-permission.dto';

/**
 * DTO for role details inside the profile response.
 */
@Exclude()
export class ProfileRoleDto {
    @ApiProperty({ example: 'c1b2a3d4-5678-4e9f-8a2b-1234567890cd' })
    @Expose()
    id: string;

    @ApiProperty({ example: 'ADMINISTRATOR' })
    @Expose()
    name: string;

    @ApiProperty({ type: [ProfilePermissionDto] })
    @Expose()
    @Type(() => ProfilePermissionDto)
    permissions: ProfilePermissionDto[];
}