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
  @IsOptional()
  employeeId?: string;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsEnum(TransactionType)
  @IsOptional()
  type?: TransactionType;
}

export class EmployerTransactionFilterDto extends PaginationDto {
  @IsString()
  @IsOptional()
  shopId?: string;

  @IsString()
  @IsOptional()
  employerId?: string;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsEnum(TransactionType)
  @IsOptional()
  type?: TransactionType;
}

export class DashboardTransactionDto extends PaginationDto {
  @IsString()
  @IsOptional()
  shopId?: string;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;

  @IsString()
  @IsOptional()
  employerId?: string;
}
