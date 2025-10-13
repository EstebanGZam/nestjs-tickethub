import { OmitType, PartialType } from '@nestjs/mapped-types';
import { CreateUserDto } from './create-user.dto';
import { ArrayUnique, IsArray, IsOptional, IsUUID } from 'class-validator';
export class UpdateUserDto extends PartialType(
  OmitType(CreateUserDto, ['roleIds'] as const),
) {
  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsUUID('4', { each: true })
  roleIds?: string[];
}
