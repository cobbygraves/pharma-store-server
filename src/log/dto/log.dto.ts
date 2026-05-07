import {
  IsString,
  IsNotEmpty,
  IsEnum,
  IsNumber,
  IsOptional,
  IsDateString,
} from 'class-validator';
import { LogType } from '../schemas/log.schema';
import { PaginationDto } from '../../app.dto';

export class CreateLogDto {
  @IsEnum(LogType)
  @IsNotEmpty()
  type: LogType | string = 'SALE';

  @IsString()
  @IsNotEmpty()
  productName: string = '';

  @IsString()
  @IsNotEmpty()
  performerName: string = '';

  @IsString()
  @IsNotEmpty()
  shopId: string = '';

  @IsNumber()
  @IsOptional()
  price?: number;

  @IsNumber()
  @IsOptional()
  oldQuantity?: number;

  @IsNumber()
  @IsOptional()
  newQuantity?: number;

  @IsNumber()
  @IsOptional()
  oldPrice?: number;

  @IsNumber()
  @IsOptional()
  newPrice?: number;
}

export class LogFilterDto extends PaginationDto {
  @IsString()
  @IsOptional()
  shopId?: string;

  @IsEnum(LogType)
  @IsOptional()
  type?: LogType | string;

  @IsString()
  @IsOptional()
  performerName?: string;

  @IsDateString()
  @IsOptional()
  startDate?: string;

  @IsDateString()
  @IsOptional()
  endDate?: string;
}
