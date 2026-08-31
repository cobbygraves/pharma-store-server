import { IsString, IsNotEmpty, IsNumber, IsPositive, Min } from 'class-validator';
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
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}
