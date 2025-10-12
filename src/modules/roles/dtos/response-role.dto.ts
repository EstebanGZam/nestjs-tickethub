import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class ResponseRoleDto {
  @Expose()
  id: string;

  @Expose()
  name: string;

  @Expose()
  description?: string;

  @Expose()
  permissionIds: string[];
}
