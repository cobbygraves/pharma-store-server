import { IsString, IsNotEmpty, IsNumber, IsPositive } from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  name: string = '';

  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  quantity: number = 0;

  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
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
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}
