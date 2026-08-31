import {
  IsString,
  IsNotEmpty,
  IsBoolean,
  IsEmail,
  MinLength,
  IsOptional,
} from 'class-validator';
import { PartialType, PickType } from '@nestjs/mapped-types';
export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  mobile: string = '';

  @IsString()
  @IsNotEmpty()
  username: string = '';

  @IsEmail()
  @IsOptional()
  email?: string;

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

/**
 * Lets an employer put an email on an account that has none. Needed because
 * Paystack will not open a checkout without one, and accounts created before
 * the email was persisted have nothing on file.
 */
export class UpdateEmployerEmailDto {
  @IsEmail()
  @IsNotEmpty()
  email: string = '';
}

// Every field needs a decorator: `whitelist: true` strips properties that have
// none, and these five had none, so an employee's permissions would have been
// dropped from the request without any error.
export class UpdateEmployeeDto {
  @IsString()
  @IsOptional()
  username?: string;

  @IsString()
  @IsOptional()
  shopId?: string;

  @IsBoolean()
  @IsOptional()
  viewSales?: boolean;

  @IsBoolean()
  @IsOptional()
  viewStock?: boolean;

  @IsBoolean()
  @IsOptional()
  authorizePayment?: boolean;

  @IsBoolean()
  @IsOptional()
  isActive?: boolean;

  @IsString()
  @IsOptional()
  role?: string;
}
