import { IsString, IsNotEmpty } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  mobile: string;
}

export class LoginResponseDto {
  id: string;
  mobile: string;
  employerId: string;
  shopId: string;
  isActive: boolean;
  username?: string;
  email?: string;
  role?: string;
  message: string;
}
