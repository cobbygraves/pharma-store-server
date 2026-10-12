import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class SaleItemDto {
  // Lines without a product (nothing to deduct) are still receipted
  @IsOptional()
  @IsString()
  productId?: string;

  @IsString()
  @IsNotEmpty()
  name: string = '';

  @IsInt()
  @Min(1)
  quantity: number = 0;

  @IsNumber()
  @Min(0)
  price: number = 0;
}

// `@Type` keeps the nested lines intact under implicit conversion; see
// CreateReceiptDto for the full story.
export class CreateSaleDto {
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => SaleItemDto)
  items: SaleItemDto[] = [];
}
