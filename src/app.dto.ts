import { IsString, IsBoolean, IsInt, IsOptional, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class PaginationDto {
  @IsInt()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  currentPage?: number = 1;

  @IsInt()
  @Min(1)
  @IsOptional()
  @Type(() => Number)
  limit?: number = 10;
}

export class UserDto {
  @IsString()
  id: string = '';

  @IsString()
  mobile: string = '';

  @IsString()
  username: string = '';

  @IsBoolean()
  isActive: boolean = false;

  @IsString()
  role: string = '';

  @IsString()
  employerId: string = '';

  @IsString()
  shopId: string = '';

  @IsString()
  shopName: string | undefined;
}
