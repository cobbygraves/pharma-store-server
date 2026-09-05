import { IsString, IsNotEmpty, IsOptional, IsBoolean } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

// No property initializers anywhere in this file. The ValidationPipe runs with
// `transform: true`, so it instantiates the DTO and any initializer executes —
// leaving the field *present* on every request. `@IsOptional()`, which is what
// PartialType applies, only skips `undefined`; an initialized field is still
// validated. A partial update that never mentioned `name` would arrive as `''`,
// fail `@IsNotEmpty()`, and — if it got past that — write the `''` to the
// document, wiping the real value.
export class CreateShopDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  location: string;

  @IsBoolean()
  @IsOptional()
  hasPaymentAuthorization?: boolean;

  @IsBoolean()
  @IsOptional()
  isSalesOpen?: boolean;
}

export class UpdateShopDto extends PartialType(CreateShopDto) {
  @IsString()
  @IsOptional()
  currentSales?: string;

  @IsString()
  @IsOptional()
  paymentAmount?: string;
}
