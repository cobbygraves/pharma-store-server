import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsOptional,
} from 'class-validator';

export class CreateProductDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  quantity: number;

  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  costPrice: number;

  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  sellingPrice: number;

  @IsString()
  @IsNotEmpty()
  shopId: string;
}

export class UpdateProductDto {
  @IsString()
  @IsOptional()
  name?: string;

  @IsNumber()
  @IsPositive()
  @IsOptional()
  quantity?: number;

  @IsNumber()
  @IsPositive()
  @IsOptional()
  costPrice?: number;

  @IsNumber()
  @IsPositive()
  @IsOptional()
  sellingPrice?: number;

  @IsString()
  @IsOptional()
  shopId?: string;
}
