import { Type } from 'class-transformer';
import {
  ArrayNotEmpty,
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

export class PaymentRequestProductDto {
  @IsString()
  @IsOptional()
  id?: string;

  @IsString()
  @IsNotEmpty()
  name: string = '';

  @IsNumber()
  @Min(1)
  quantity: number = 0;

  @IsNumber()
  @Min(0)
  price: number = 0;

  @IsNumber()
  @IsOptional()
  costPrice?: number;
}

export class CreatePaymentRequestDto {
  @IsArray()
  @ArrayNotEmpty()
  @ValidateNested({ each: true })
  @Type(() => PaymentRequestProductDto)
  products: PaymentRequestProductDto[] = [];
}
