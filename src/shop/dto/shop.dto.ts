import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { PartialType, PickType } from '@nestjs/mapped-types';

export class CreateShopDto {
  @IsString()
  @IsNotEmpty()
  name: string = '';

  @IsString()
  @IsNotEmpty()
  location: string = '';

  @IsString()
  @IsNotEmpty()
  isSalesOpen: boolean = false;
}

export class UpdateShopDto extends PartialType(CreateShopDto) {
  @IsString()
  @IsOptional()
  currentSales?: string;

  @IsString()
  @IsOptional()
  paymentAmount?: string;
}
