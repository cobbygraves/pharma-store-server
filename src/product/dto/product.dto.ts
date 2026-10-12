import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  Min,
  IsOptional,
  IsDateString,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  name: string = '';

  @IsNumber()
  @Min(0)
  quantity: number = 0;

  @IsNumber()
  @Min(0)
  costPrice: number = 0;

  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  sellingPrice: number = 0;

  @IsString()
  @IsNotEmpty()
  shopId: string = '';

  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  lowStockAlert: number = 3;

  // Expiry of the stock being added; omitted means unknown
  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @IsOptional()
  @IsString()
  batchNo?: string;
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}

export class UpdateBatchDto {
  @IsOptional()
  @IsDateString()
  expiryDate?: string;

  @IsOptional()
  @IsString()
  batchNo?: string;
}
