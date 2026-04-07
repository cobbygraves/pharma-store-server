import { IsString, IsNotEmpty, MinLength, maxLength } from 'class-validator';

export class LoginDto {
  @IsString()
  @IsNotEmpty()
  mobile: string = '';

  @IsString()
  @IsNotEmpty()
  pin: string = '';
}

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  mobile: string = '';

  @IsString()
  @IsNotEmpty()
  username: string = '';

  @IsString()
  @IsNotEmpty()
  @MinLength(4)
  pin: string = '';

  @IsString()
  @IsNotEmpty()
  confirmPin: string = '';
}

export class RequestPinResetDto {
  @IsString()
  @IsNotEmpty()
  mobile: string = '';
}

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

  isActive?: boolean;

  role?: string;
}
