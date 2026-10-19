import { Transform, Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsDateString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

import { PaginationDto } from '../../app.dto';

// The `@Type` below is what keeps these line items intact. The ValidationPipe
// runs with `enableImplicitConversion`, and TypeScript can only reflect
// `design:type: Array` for an array property — it cannot encode the element
// type. Without `@Type`, class-transformer coerces every element to that
// reflected `Array`, so each `{ name, quantity, price }` arrived as `[]` and the
// receipt was saved with its line items blanked. Mirrors CreatePaymentRequestDto.
export class ReceiptProductDto {
  @IsString()
  @IsNotEmpty()
  name: string = '';

  @IsNumber()
  @Min(1)
  quantity: number = 0;

  @IsNumber()
  @Min(0)
  price: number = 0;
}

export class CreateReceiptDto {
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => ReceiptProductDto)
  products: ReceiptProductDto[] = [];
}

export class ShopReceiptFilterDto extends PaginationDto {
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  employeeId?: string;

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  shopId?: string;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  // Query strings arrive as text; only the literal 'true' turns it on
  @Transform(({ obj }) => obj.flagged === true || obj.flagged === 'true')
  @IsBoolean()
  @IsOptional()
  flagged?: boolean;
}
