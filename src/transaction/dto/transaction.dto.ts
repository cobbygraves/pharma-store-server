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

export class EmployerTransactionFilterDto {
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

export class DashboardTransactionDto {
  @IsString()
  @IsNotEmpty()
  @IsOptional()
  shopId?: string;

  @IsDateString()
  @IsNotEmpty()
  date: string = '';

  @IsString()
  @IsNotEmpty()
  employerId: string = '';
}
