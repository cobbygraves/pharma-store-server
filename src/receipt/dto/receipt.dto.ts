import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsDateString,
} from 'class-validator';
import { PartialType } from '@nestjs/mapped-types';
import { PaginationDto } from '../../app.dto';

export class CreateReceiptDto {
  @IsNotEmpty()
  products: {
    name: String;
    quantity: Number;
    price: Number;
  }[] = [];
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
  @IsNotEmpty()
  startDate: string = '';

  @IsDateString()
  @IsNotEmpty()
  endDate: string = '';
}
