import { IsString, IsNotEmpty, IsBoolean } from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  mobile: string = '';

  @IsString()
  @IsNotEmpty()
  username: string = '';

  @IsString()
  @IsNotEmpty()
  shopId: string = '';

  @IsBoolean()
  viewStock: boolean = false;

  @IsBoolean()
  viewSales: boolean = false;

  @IsBoolean()
  authorizePayment: boolean = false;
}

export class VerifyOtpDto {
  @IsString()
  @IsNotEmpty()
  mobile: string = '';

  @IsString()
  @IsNotEmpty()
  otp: string = '';
}

export class ToggleActivationDto {
  @IsString()
  @IsNotEmpty()
  id: string = '';

  @IsNotEmpty()
  status: boolean = true;
}
