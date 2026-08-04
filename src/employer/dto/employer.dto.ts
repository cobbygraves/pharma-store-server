import {
  IsString,
  IsNotEmpty,
  MinLength,
  IsOptional,
  isEmail,
} from 'class-validator';
import { PartialType, PickType } from '@nestjs/mapped-types';
export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  mobile: string = '';

  @IsString()
  @IsNotEmpty()
  username: string = '';

  @IsString()
  @IsOptional()
  email: string = '';

  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  pin: string = '';

  @IsString()
  @IsNotEmpty()
  confirmPin: string = '';
}

export class LoginDto extends PickType(RegisterDto, [
  'mobile',
  'pin',
] as const) {}

export class RequestPinResetDto extends PickType(RegisterDto, [
  'mobile',
] as const) {}

export class VerifyOtpDto extends PickType(RegisterDto, ['mobile'] as const) {}

export class ResetPinDto {
  @IsString()
  @IsNotEmpty()
  mobile: string = '';

  @IsString()
  @IsNotEmpty()
  otp: string = '';

  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  newPin: string = '';

  @IsString()
  @IsNotEmpty()
  confirmPin: string = '';
}

export class UpdateEmployeeDto {
  @IsString()
  username?: string;

  @IsString()
  shopId?: string;
  viewSales?: boolean;
  viewStock?: boolean;
  authorizePayment?: boolean;

  isActive?: boolean;

  role?: string;
}
