import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsNumber,
  IsPositive,
  IsOptional,
  IsDateString,
} from 'class-validator';
import { TransactionType } from '../schemas/transaction.schema';
import { PaginationDto } from '../../app.dto';

export class CreateTransactionDto {
  @IsEnum(TransactionType)
  @IsNotEmpty()
  @IsOptional()
  type?: TransactionType;

  @IsString()
  @IsOptional()
  description?: string;

  @IsNumber()
  @IsPositive()
  @IsNotEmpty()
  amount: number = 0;
}

export class ShopTransactionFilterDto extends PaginationDto {
  @IsString()
  @IsNotEmpty()
  shopId: string = '';

  @IsString()
  @IsNotEmpty()
  @IsOptional()
  employeeId?: string;

  @IsDateString()
  @IsNotEmpty()
  startDate: string = '';

  @IsDateString()
  @IsNotEmpty()
  endDate: string = '';

  @IsEnum(TransactionType)
  @IsOptional()
  type?: TransactionType;
}

export class EmployerTransactionFilterDto extends PaginationDto {
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  shopId?: string;

  @IsString()
  @IsNotEmpty()
  employerId: string = '';

  @IsDateString()
  @IsNotEmpty()
  startDate: string = '';

  @IsDateString()
  @IsNotEmpty()
  endDate: string = '';

  @IsEnum(TransactionType)
  @IsOptional()
  type?: TransactionType;
}

export class DashboardTransactionDto extends PaginationDto {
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

  @IsString()
  @IsNotEmpty()
  employerId: string = '';
}
