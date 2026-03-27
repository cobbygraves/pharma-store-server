import { IsString, IsBoolean } from 'class-validator';

export class UserDto {
  @IsString()
  id: string;

  @IsString()
  mobile: string;

  @IsString()
  username: string;

  @IsBoolean()
  isActive: boolean;

  @IsString()
  role: string;

  @IsString()
  employerId: string;

  @IsString()
  shopId: string;

  @IsString()
  shopName: string | undefined;
}
