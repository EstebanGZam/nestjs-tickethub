import { Exclude, Expose } from 'class-transformer';
import { ApiProperty } from '@nestjs/swagger';

/**
 * DTO for permission details inside the profile response.
 */
@Exclude()
export class ProfilePermissionDto {
    @ApiProperty({ example: 'b1a7e8c2-1234-4cde-8f2a-1234567890ab' })
    @Expose()
    id: string;

    @ApiProperty({ example: 'manage_users' })
    @Expose()
    name: string;
}