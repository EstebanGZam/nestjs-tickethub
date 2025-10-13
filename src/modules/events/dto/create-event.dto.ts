import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsDate, IsOptional, IsString, Length } from 'class-validator';

export class CreateEventDto {
    @ApiProperty({ example: 'Rock Festival 2025' })
    @IsString()
    @Length(3, 120)
    title: string;

    @ApiPropertyOptional({ example: 'Two-day live music event' })
    @IsOptional()
    @IsString()
    @Length(0, 500)
    description?: string;

    @ApiProperty({ example: '2025-12-12T20:00:00.000Z' })
    @Type(() => Date)
    @IsDate()
    date: Date;

    @ApiProperty({ example: 'Main Stadium' })
    @IsString()
    @Length(2, 160)
    location: string;

    @ApiPropertyOptional({ example: true })
    @IsOptional()
    @IsBoolean()
    isPublic?: boolean = true;
}
