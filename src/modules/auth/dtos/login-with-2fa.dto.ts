import { IsString, IsNotEmpty, Length, IsEmail } from 'class-validator';

export class LoginWith2FADto {
  @IsEmail()
  @IsString()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty()
  password: string;

  @IsString()
  @Length(6, 8)
  totpCode?: string;
}
