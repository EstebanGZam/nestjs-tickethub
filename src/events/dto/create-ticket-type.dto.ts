import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';

export class CreateTicketTypeDto {
    @IsString()
    category: string;

    @IsInt()
    @Min(0)
    price: number;

    @IsInt()
    @Min(0)
    stock: number;

    @IsBoolean()
    @IsOptional()
    isPublic?: boolean; // <- opcional
}
