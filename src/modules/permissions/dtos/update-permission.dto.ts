import { PartialType } from '@nestjs/mapped-types';
import { CreatePermissionDto } from './create-permission.dto';

/**
 * DTO for updating an existing permission. All fields are optional.
 * Extends CreatePermissionDto, but allows partial updates.
 */
export class UpdatePermissionDto extends PartialType(CreatePermissionDto) {}
