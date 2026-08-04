import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

export class CreateShopDto {
  @IsString()
  @IsNotEmpty()
  name: string = '';

  @IsString()
  @IsNotEmpty()
  location: string = '';

  @IsBoolean()
  @IsOptional()
  hasPaymentAuthorization?: boolean;

  @IsBoolean()
  @IsOptional()
  isSalesOpen?: boolean;
}

// PartialType already re-declares every field above as optional. Do not add
// property initializers here: once a ValidationPipe with `transform: true` is
// enabled, an initializer makes the field present on every request, so an
// update that never mentioned hasPaymentAuthorization would write `false`
// over it.
export class UpdateShopDto extends PartialType(CreateShopDto) {
  @IsString()
  @IsOptional()
  currentSales?: string;

  @IsString()
  @IsOptional()
  paymentAmount?: string;
}
