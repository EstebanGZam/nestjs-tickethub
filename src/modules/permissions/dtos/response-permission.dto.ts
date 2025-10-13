import { Exclude, Expose } from 'class-transformer';

@Exclude()
export class ResponsePermissionDto {
  @Expose()
  id: string;

  @Expose()
  name: string;

  @Expose()
  description?: string;
}
