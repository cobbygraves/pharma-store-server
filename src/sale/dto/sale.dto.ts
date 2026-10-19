import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayNotEmpty,
  IsArray,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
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

  // Generated on the device. Sending the same sale again (a retry after a
  // timeout) returns the first receipt instead of selling twice.
  @IsOptional()
  @IsUUID()
  clientSaleId?: string;
}

/** A sale the offline till made while it could not reach the server */
export class OfflineSaleDto {
  @IsUUID()
  clientSaleId: string = '';

  // When the sale was made, by the device clock
  @IsDateString()
  soldAt: string = '';

  // Who was signed in on the till when the sale was made
  @IsString()
  @IsNotEmpty()
  employeeId: string = '';

  // The number printed on the customer's receipt, e.g. RCP-T1-0042
  @IsString()
  @Matches(/^RCP-T\d+-\d+$/)
  receiptCode: string = '';

  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => SaleItemDto)
  items: SaleItemDto[] = [];
}

export class SyncSalesDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  deviceId: string = '';

  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => OfflineSaleDto)
  sales: OfflineSaleDto[] = [];
}
