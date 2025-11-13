import { Exclude, Expose } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO para exponer roles en respuestas de la API.
 * No incluye campos sensibles ni fechas internas.
 */
@Exclude()
export class ResponseRoleDto {
  /**
   * Identificador único del rol (UUID).
   */
  @ApiProperty({
    description: 'Unique identifier for the role (UUID).',
    example: 'c1b2a3d4-5678-4e9f-8a2b-1234567890cd',
  })
  @Expose()
  id: string;

  /**
   * Nombre del rol.
   */
  @ApiProperty({
    description: 'Name of the role.',
    example: 'ADMINISTRATOR',
  })
  @Expose()
  name: string;

  /**
   * Descripción opcional del rol.
   */
  @ApiPropertyOptional({
    description: 'Optional description of the role.',
    example: 'Administrator role with full permissions',
  })
  @Expose()
  description?: string;

  /**
   * Indica si el rol es un rol de sistema que no puede ser modificado o eliminado.
   */
  @ApiProperty({
    description:
      'Indicates if the role is a system role that cannot be modified or deleted.',
    example: false,
  })
  @Expose()
  isGeneric: boolean;

  /**
   * Arreglo de UUIDs de permisos asignados al rol.
   * Nota: Es opcional poblar este arreglo si no cargas la relación en la consulta.
   */
  @ApiProperty({
    description: 'Array of permission UUIDs assigned to the role.',
    type: [String],
    example: ['c1b2a3d4-5678-4e9f-8a2b-1234567890cd'],
  })
  @Expose()
  permissionIds: string[] = [];
}
